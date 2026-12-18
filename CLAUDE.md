# Santin Compras

App web (PWA) de lista de compras do Allysson Santin, **compartilhada em tempo real** entre duas ou mais pessoas pelo Firebase.
Projeto **separado** do "Pra Onde Foi?" (repositório `praondefoi`): não misturar código, arquivos nem configurações dos dois.

- Site: https://allyssonsant21.github.io/SantinCompras/
- Repositório: `AllyssonSant21/SantinCompras` (branch `main`, publicado pelo GitHub Pages, pasta `/ (root)`)
- Sem build, sem npm: HTML + CSS + JavaScript puro. Um push na `main` publica o site em 1–2 minutos.

## Como trabalhar com o Allysson

- Responder em **português do Brasil**, com linguagem simples.
- Em tutoriais técnicos (instalação/configuração): ir com calma, na ordem certa, explicando para que serve cada passo ou comando.
- Ele usa o app no celular; testar sempre pensando em tela pequena (até 560px de largura).

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | Página única: estilo (CSS no `<style>`) e telas (lista com abas Todos/Faltam/No carrinho/Buscar, editar item, compartilhar, entrar na lista, confirmação). Carrega `app.js` como módulo. |
| `app.js` | Toda a lógica: Firebase, código da lista, adicionar/editar/apagar itens, sugestões enquanto digita, aba Buscar (procura na lista sem ligar para acento; se não achar, oferece pôr o item ou um nome parecido), un/kg, histórico de preços, totais, "Desfazer". |
| `catalogo.js` | Banco fixo de sugestões (`window.CATALOGO`): nomes de produtos comuns; os que terminam com ` *` são vendidos por kg. |
| `sw.js` | Service worker: guarda o app no aparelho para abrir sem internet. Ao mudar arquivos, **aumentar a versão** em `CACHE` (ex.: `santin-compras-v6`). |
| `manifest.webmanifest` | Nome, cores e ícones para instalar na tela inicial. |
| `icone-*.png`, `apple-touch-icon.png` | Ícones do app. |

## Visual

**Tema escuro para todos** (pedido do Allysson), na estética do Pra Onde Foi?: fundo grafite `#141414`, cartões `#1e1e1e`, dourado `#FED13D` nos botões e destaques, marinho `#0E1525`, fonte Libre Franklin, botões em pílula, janelas que sobem de baixo, cantos de 10–22px. As cores ficam nas variáveis CSS do `:root` em `index.html`: os valores claros ainda estão lá, mas os blocos `@media all{…}` (antes `prefers-color-scheme: dark`) sobrescrevem sempre. Para voltar ao modo automático, trocar `@media all` por `@media (prefers-color-scheme: dark)` e tirar `color-scheme:dark` do `:root`.

## Firebase

- Projeto: `santin-compras` (console.firebase.google.com, conta Google do Allysson).
- Banco: **Cloud Firestore**, edição Standard, local `southamerica-east1` (São Paulo).
- SDK carregado por CDN: `https://www.gstatic.com/firebasejs/10.12.2/...` (firebase-app e firebase-firestore).
- A configuração (`firebaseConfig`) fica no topo do `app.js`. A `apiKey` web **não é segredo**; quem protege os dados são as regras.
- Cache offline do Firestore ligado (`persistentLocalCache`): funciona sem internet e sincroniza quando volta.
- Não há login (Firebase Auth). O acesso é pelo **código da lista**.

### Estrutura dos dados

```
listas/{codigo}/itens/{id}     → { nome, qtd, un, preco, ok, ordem, ant? }
listas/{codigo}/precos/{p_<nome codificado>} → { k, nome, preco, un, id, em, ps }
```

- `codigo`: formato `santin-xxxx-xxxx` (gerado com `crypto.getRandomValues`), mínimo 12 caracteres, só `a-z 0-9 -`.
- `itens`: `qtd` e `preco` são números; `un` = `'un'` ou `'kg'` (sem `un` = unidade); `preco` é por unidade ou por kg (0 = sem preço); `ok` = já no carrinho; `ordem` = timestamp para ordenar; `ant` = preço da compra anterior, guardado quando o item vai ao carrinho.
- `precos`: histórico por item, usado nas sugestões e no "mais caro/mais barato que da última vez". `k` = nome normalizado (minúsculas, sem acento, espaços únicos: "Café" = "cafe"); `nome` = como mostrar; `un`; `preco` = último preço pago (0 = só lembrado, nunca teve preço); `em` = quando foi gravado; `ps` = até 6 últimos preços `[{p, em}]`. O ID do documento é `p_` + `encodeURIComponent(k)`. Documentos antigos (sem `em`, `k` só em minúsculas) continuam valendo: ao ler, fica o registro mais novo de cada nome normalizado.

### Regras de segurança (publicadas no console, aba Regras do Firestore)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /listas/{lista}/{colecao}/{doc} {
      allow read, write: if lista.size() >= 12
                         && colecao in ['itens', 'precos'];
    }
  }
}
```

Ninguém consegue listar quais códigos existem; só entra quem sabe o código. Se mudar a estrutura dos dados, **atualizar as regras no console** também (elas não ficam neste repositório).

## Como o compartilhamento funciona

1. Primeira vez: tela "Lista compartilhada" → **Criar lista nova** (gera o código) ou **Entrar nesta lista** (digita o código ou cola o link).
2. Ao criar, os itens antigos que estavam só no `localStorage` do aparelho (`lista-compras-v1` e `lista-compras-precos-v1`, da versão antiga) sobem para a nuvem e só então são apagados do aparelho.
3. O código fica salvo em `localStorage` (`lista-codigo`).
4. Link de convite: `...SantinCompras/?lista=<codigo>`. Ao abrir, entra direto na lista e o código sai da barra de endereço.
5. Botão no canto de cima (ícone de pessoa com +): mostra o código, envia pelo WhatsApp (`wa.me`), copia o link ou troca de lista.
6. Todos que têm o código editam igual. Se dois mudam o mesmo item ao mesmo tempo, vale a última gravação.

## Cuidados ao mexer

- Não voltar a salvar a lista no `localStorage`; a fonte da verdade é o Firestore (`onSnapshot` atualiza a tela).
- Gravar só com `setDoc`/`deleteDoc`/`writeBatch` nos caminhos acima; outros caminhos são bloqueados pelas regras.
- Escapar texto do usuário com `esc()` antes de pôr no HTML.
- Depois de mudar qualquer arquivo publicado, subir a versão do `CACHE` em `sw.js`, senão o celular continua com a versão velha.
- Celular com o app instalado: pode precisar fechar e abrir duas vezes para pegar a versão nova.

## Ideias pendentes

- Separar a lista em compras **mensais** e **semanais** (sugerido; o Allysson preferiu manter simples por enquanto).
- Se precisar de mais segurança: login com conta Google (Firebase Auth) e regras por usuário.
