# Painel de parede no iPhone 7 Plus

Um painel compacto, numa só coluna, para o iPhone 7 Plus ficar fixo na parede (corredor ou quarto).

- Dashboard: `homeassistant/dashboards/painel-iphone.yaml`
- Tema escuro: `homeassistant/themes/control-room.yaml`

De cima para baixo: hora e número de luzes acesas, 4 botões grandes (Corredor, Apagar tudo, Abrir estores, Fechar estores), as luzes (candeeiros com brilho e temperatura de cor) e os 5 estores com subir/parar/descer.

Usa só cartões nativos do Home Assistant, sem nada do HACS, para carregar bem num iPhone antigo.

## Antes de começar

Os IDs de entidade são os de `docs/DEVICES.md` (Fase 0), incluindo os grupos `light.todas_as_luzes` e `cover.todas_as_persianas` de `homeassistant/packages/grupos.yaml`. Quando passares os dispositivos para o Zigbee2MQTT, os IDs podem mudar: ou renomeias as entidades no HA para estes nomes, ou trocas os nomes no YAML.

## Instalar

1. Copia `themes/control-room.yaml` para a pasta `themes/` do HA e acrescenta ao `configuration.yaml`:

   ```yaml
   frontend:
     themes: !include_dir_merge_named themes

   lovelace:
     dashboards:
       painel-iphone:
         mode: yaml
         filename: dashboards/painel-iphone.yaml
         title: Painel
         icon: mdi:cellphone
         show_in_sidebar: true
   ```

2. Copia `dashboards/painel-iphone.yaml` para a pasta `dashboards/` do HA.
3. Reinicia o HA (Definições → Sistema → Reiniciar).

## Preparar o iPhone

1. **Utilizador próprio.** Cria um utilizador "Painel" sem permissões de administrador (Definições → Pessoas → Utilizadores). Assim, se alguém mexer no iPhone, não chega às definições.
2. **Abrir no Safari** `http://<ip-do-ha>:8123/painel-iphone/casa` e entra com o utilizador Painel.
3. **Ecrã principal.** Partilhar → Adicionar ao ecrã principal. Aberto a partir daí, o painel ocupa o ecrã todo, sem barras do Safari.
4. **Perfil do utilizador Painel** (canto inferior esquerdo no HA): tema "Control Room", e esconde os itens da barra lateral que não interessam.
5. **Não bloquear.** Definições → Ecrã e brilho → Bloqueio automático → Nunca. Deixa-o sempre ligado ao carregador.
6. **Acesso Guiado.** Definições → Acessibilidade → Acesso Guiado → ativar e definir código. Abre o painel e carrega três vezes no botão principal para trancar o iPhone nesse ecrã.

## Atenção ao iOS 15

O iPhone 7 Plus fica no iOS 15, que o Home Assistant já não garante oficialmente:

- A app Companion deixou de suportar o iOS 15 a partir da versão 2026.8.0 (a última compatível é a 2026.7.1). Por isso usamos o Safari.
- O HA 2026.6.0 deixou de abrir no Safari do iOS 15 (ecrã em branco com o logótipo). Foi corrigido pouco depois (a comunidade aponta para a 2026.6.2), mas pode voltar a acontecer numa atualização futura. Se um dia o painel ficar em branco depois de atualizares o HA, a causa é provavelmente esta, não o painel.

Fontes: [anúncio da app Companion](https://www.home-assistant.io/blog/2026/07/07/companion-app-changing-support-for-apple-platforms/), [tópico na comunidade sobre o 2026.6](https://community.home-assistant.io/t/update-2026-6-homeassistant-won-t-start-anymore-on-my-iphone-6s-with-ios-15-8-8/1012838).

## Mudar de divisão

Se o puseres num quarto em vez do corredor, troca o primeiro botão (`light.corredor`) pela luz desse quarto, e sobe a secção dessa divisão para logo a seguir às ações rápidas.
