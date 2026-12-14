-- A tarefa `gerar_rubrica` (assistente-e-papel-na-discursiva, 3.0; Tech Spec, seção 3; regra 80, item 9). Só expande: o código anterior não conhece a tarefa e nunca a grava. Duas coisas:
--
-- (1) `execucao_agente_tarefa_valida` e o par `execucao_agente_tarefa_da_funcao` passam a aceitar (`gerar_rubrica`, `conversa_e_ferramentas`), e continuam recusando o resto;
-- (2) o check novo `consumo_ia_rubrica_sem_conversa`: nesta tarefa, `entrada` e `saida` são nulas, porque o enunciado do cartão é texto livre e pode trazer texto de aluno (D62).
--
-- Os três entram `NOT VALID`, sem varrer `execucao_agente` nem `consumo_ia`, que são as que crescem com o Tutor: a linha nova e a alterada já são conferidas. O `VALIDATE` fica para uma migration à parte (`TODO.md`). O
-- `DROP` e o `ADD CONSTRAINT` pedem `ACCESS EXCLUSIVE` por um instante, e o `lock_timeout` de 5 s desfaz a transação se a trava não vier (`docs/runbook.md`, "Se a 0078 falhar no deploy").
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "execucao_agente" DROP CONSTRAINT "execucao_agente_tarefa_valida";--> statement-breakpoint
ALTER TABLE "execucao_agente" DROP CONSTRAINT "execucao_agente_tarefa_da_funcao";--> statement-breakpoint
ALTER TABLE "consumo_ia" ADD CONSTRAINT "consumo_ia_rubrica_sem_conversa" CHECK ("consumo_ia"."tarefa" <> 'gerar_rubrica' or ("consumo_ia"."entrada" is null and "consumo_ia"."saida" is null)) NOT VALID;--> statement-breakpoint
ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_valida" CHECK ("execucao_agente"."tarefa" in ('propor_ferramenta', 'gerar_atividade_objetiva', 'gerar_plano_de_aula', 'adaptar_atividade', 'turno_do_tutor', 'relatorio_da_correcao', 'resumo_do_analista', 'classificar_secoes', 'gerar_rubrica')) NOT VALID;--> statement-breakpoint
ALTER TABLE "execucao_agente" ADD CONSTRAINT "execucao_agente_tarefa_da_funcao" CHECK (("execucao_agente"."tarefa", "execucao_agente"."funcao") in (('propor_ferramenta', 'conversa_e_ferramentas'), ('gerar_atividade_objetiva', 'conversa_e_ferramentas'), ('gerar_plano_de_aula', 'conversa_e_ferramentas'), ('adaptar_atividade', 'adaptacao'), ('turno_do_tutor', 'tutor_com_o_aluno'), ('relatorio_da_correcao', 'correcao_de_objetiva'), ('resumo_do_analista', 'resumo_e_alerta'), ('classificar_secoes', 'classificacao_do_material'), ('gerar_rubrica', 'conversa_e_ferramentas'))) NOT VALID;
