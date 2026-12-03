# Lembra Aí: app Android

Lembretes do dia a dia (água, gás, compras, contas) com avisos no celular nos horários que você escolher.
Tudo fica guardado no próprio celular, e os avisos tocam mesmo sem internet.

## Como gerar o app (uma vez só, uns 15 minutos)

### 1. Crie o repositório no GitHub
1. Entre em https://github.com/new
2. Em **Repository name**, escreva `lembra-ai`
3. Marque **Private** (importante: a pasta `assinatura` guarda a chave do seu app)
4. Clique em **Create repository**

### 2. Envie os arquivos
1. Descompacte o arquivo `lembra-ai-android.zip` no computador.
2. Na página do repositório novo, clique no link **uploading an existing file**.
3. Abra a pasta `lembra-ai` que saiu do zip, selecione **tudo o que está dentro dela** e arraste para a página do GitHub.
   - No Mac, a pasta `.github` fica escondida: aperte **Cmd + Shift + .** (ponto) no Finder para ela aparecer.
4. Espere os arquivos carregarem e clique em **Commit changes**.

> Se a pasta `.github` não subir: no repositório, clique em **Add file → Create new file**, escreva o nome
> `.github/workflows/gerar-apk.yml`, cole o conteúdo do arquivo de mesmo nome que veio no zip e clique em **Commit changes**.

### 3. Espere o GitHub montar o app
1. Clique na aba **Actions** do repositório. Vai aparecer **Gerar o app (APK)** rodando (bolinha amarela).
   - Se aparecer um botão verde pedindo para habilitar as Actions, clique nele. Depois clique em **Gerar o app (APK)** → **Run workflow**.
2. Em uns 5 a 8 minutos a bolinha fica verde.

### 4. Instale no celular
1. No celular, entre no GitHub (no navegador ou no app do GitHub) e abra o seu repositório `lembra-ai`.
2. Toque em **Releases** e depois em **LembraAi.apk** para baixar.
3. Toque no arquivo baixado. O Android vai pedir para **permitir instalar apps desta fonte**: permita.
4. Se o Play Protect avisar que o app não é conhecido, toque em **Mais detalhes → Instalar mesmo assim**.
   Isso é normal para apps que não vêm da Play Store.

### 5. Primeiro uso
1. Abra o **Lembra Aí** e **permita as notificações**.
2. Se aparecer **Ativar horário exato**, toque e ligue **Alarmes e lembretes** para o app, para que ele avise no minuto certo.
3. Toque em **Testar aviso**: em 5 segundos chega uma notificação de teste.
4. Em cada item, diga **quando foi a última vez**. Em **Configurações**, escolha os horários e os dias dos avisos.

## Listas de compras (checklist)
Na aba **Listas**, toque em **Nova lista** e cole a lista do WhatsApp ou das notas. O app entende sozinho:
- **Nome:** se a primeira linha começar com "Lista…" (ex.: `- Lista Vale`), vira o nome da lista.
- **Seções:** linhas **sem traço** (Carnes, Temperos, Legumes e verduras…) viram seções. Linhas que terminam com `:` também.
- **Itens:** cada linha com `-`, `•` ou número vira um item. A quantidade é separada do nome:
  `1kg de filezinho` → Filezinho · 1 kg, `Batatas 8-7` → Batatas · 7 a 8, `2 creme de leite` → Creme de leite · 2.
- Antes de criar, aparece uma prévia de como ele entendeu. Dá para corrigir o texto ali mesmo.

No mercado, toque no item para marcar. **Adicionar em…** põe um item novo na seção. O lápis edita a lista inteira como texto
(o que já foi pego aparece com ✓). **Enviar lista** manda no WhatsApp; **Desmarcar tudo** deixa a lista pronta para a próxima compra.
Cada lista tem uma categoria (Mercado, Farmácia…) e aparece também no **Hoje** quando você filtra por ela.
A antiga lista automática dos lembretes continua lá, no cartão **Do que está acabando**. O backup agora inclui as listas.

## Dicas
- **Avisos atrasando?** Em alguns celulares (Samsung, Xiaomi, Motorola), vá em Configurações → Apps → Lembra Aí → Bateria e escolha **Sem restrições**.
- **Trocar de celular:** em Configurações → Backup, toque em **Exportar backup** e guarde o texto (mande para você mesmo no WhatsApp, por exemplo). No celular novo, use **Importar backup**.
- **Versão nova do app:** toda vez que um arquivo do repositório muda, o GitHub gera uma versão nova em Releases. É só instalar por cima: seus lembretes continuam lá.
- **Abra o app de vez em quando:** os avisos ficam agendados para os próximos 30 dias e são reagendados sempre que você abre o app ou marca algo.

## O que tem aqui (para quem for mexer)
- `www/index.html`: a tela (visual).
- `src/main.js`: a lógica (itens, vencimentos, avisos, configurações, listas). `npm run build` junta tudo em `www/app.js`.
- `src/lista-texto.js`: o leitor que transforma o texto colado em seções, itens e quantidades (e o caminho de volta, para editar e enviar).
- `recursos/android/res`: ícone, tela de abertura e ícone da notificação. `scripts/gerar_icones.py` gera esses arquivos de novo.
- `scripts/personalizar.mjs`: aplica ícones e assinatura no projeto Android gerado.
- `.github/workflows/gerar-apk.yml`: a receita que o GitHub usa para montar o APK.
- Feito com Capacitor 9 (Node 24, Java 21).
