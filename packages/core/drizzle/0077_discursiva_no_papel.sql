-- Assistente e papel na discursiva (assistente-e-papel-na-discursiva, tarefa 1.0; Tech Spec, seções 3 e 7c; D55, D56; regra 10; regra 70, item 2a). Só troca o corpo de uma função: a validação do lote (0075) ganha o ramo da
-- prova no papel. Nenhuma tabela, coluna, índice nem gatilho muda, e o ramo da prova online segue como estava. Sem o ramo, o lote no papel passaria vazio: no papel não há `resposta_discursiva`, o texto fica na folha.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
-- No papel, **cada** discursiva de **cada** aluno do lote pede o lançamento do professor, inclusive a em branco (linha com `niveis` nulo). Os números vão de `q + 1` a `q + d`, das `q` objetivas e `d` discursivas do artefato.
-- A numeração vale porque o artefato aplicado não muda depois de gravado (`atividade-aplicada.ts`): quem passar a editar o artefato aplicado precisa rever este gatilho.
-- O ramo compara `modo` por igualdade: um modo de papel novo passaria sem pedir lançamento, e entra aqui junto com ele.
-- A aplicação e o artefato se leem por chave, na escola e no ano de `NEW`; os alunos, por `(escola, entrega)` em `correcao`; cada versão, pelo prefixo do índice único, travada (`for share`) até o commit, como no ramo online. Nenhuma junção.
CREATE OR REPLACE FUNCTION "exigir_discursivas_do_lote_corrigidas"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  escrita record;
  do_lote record;
  aplicacao record;
  conteudo_do_artefato jsonb;
  objetivas integer;
  discursivas integer;
  posicao integer;
BEGIN
  FOR escrita IN
    SELECT r."aluno_id", r."numero" FROM "resposta_discursiva" r
    WHERE r."escola_id" = NEW."escola_id" AND r."ano_letivo_id" = NEW."ano_letivo_id" AND r."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND r."texto" ~ '\S'
  LOOP
    PERFORM 1 FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id" AND c."aluno_id" = escrita."aluno_id";
    IF NOT FOUND THEN
      CONTINUE;
    END IF;
    PERFORM 1 FROM "correcao_discursiva" d
      WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = escrita."aluno_id" AND d."numero" = escrita."numero"
      FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'há discursiva do lote sem a correção do professor' USING ERRCODE = 'check_violation', CONSTRAINT = 'validacao_do_lote_discursivas_corrigidas', TABLE = TG_TABLE_NAME;
    END IF;
  END LOOP;
  SELECT a."modo", a."artefato_id" INTO aplicacao FROM "atividade_aplicada" a
    WHERE a."escola_id" = NEW."escola_id" AND a."ano_letivo_id" = NEW."ano_letivo_id" AND a."id" = NEW."atividade_aplicada_id";
  IF aplicacao."modo" = 'papel_foto' THEN
    SELECT art."conteudo" INTO conteudo_do_artefato FROM "artefato" art WHERE art."escola_id" = NEW."escola_id" AND art."ano_letivo_id" = NEW."ano_letivo_id" AND art."id" = aplicacao."artefato_id";
    objetivas := jsonb_array_length(conteudo_do_artefato -> 'questoes');
    -- A atividade sem discursiva não tem a chave.
    discursivas := coalesce(jsonb_array_length(conteudo_do_artefato -> 'discursivas'), 0);
    FOR do_lote IN
      SELECT c."aluno_id" FROM "correcao" c WHERE c."escola_id" = NEW."escola_id" AND c."entrega_id" = NEW."entrega_id"
    LOOP
      FOR posicao IN objetivas + 1 .. objetivas + discursivas LOOP
        PERFORM 1 FROM "correcao_discursiva" d
          WHERE d."escola_id" = NEW."escola_id" AND d."atividade_aplicada_id" = NEW."atividade_aplicada_id" AND d."aluno_id" = do_lote."aluno_id" AND d."numero" = posicao
          FOR SHARE;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'há discursiva do lote sem a correção do professor' USING ERRCODE = 'check_violation', CONSTRAINT = 'validacao_do_lote_discursivas_corrigidas', TABLE = TG_TABLE_NAME;
        END IF;
      END LOOP;
    END LOOP;
  END IF;
  RETURN NULL;
END
$$;
