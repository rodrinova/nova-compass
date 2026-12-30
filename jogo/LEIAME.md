# Do esquisso ao saldo

Jogo ao vivo da NOVA: um ecrã grande e um telemóvel por pessoa.

- **Computador (quem apresenta):** abre `/jogo/`. Mostra o QR e o código de quatro algarismos. `?ecra` força este modo.
- **Telemóveis (quem joga):** leem o QR, ou abrem o mesmo endereço e escrevem o código. `?entrar` força este modo.
- **Avançar:** só no computador, com o botão, a barra de espaço ou a seta direita.
- **Cada pergunta:** quantos já responderam, depois as respostas em percentagem, depois as notas do conselho, a explicação e as cotações.
- **Ensaio num só computador:** `?ecra&local`, com `&local` também nos telemóveis.

## Como funciona

Três atos, 14 decisões. Cada pessoa é CEO da sua oficina, com cotação inicial de 10 euros. O conselho dá uma nota de 0 a 20 a cada opção: 20 sobe a cotação 20%, 10 deixa-a igual, 0 desce-a 20%. Não decidir vale 5.
As perguntas, notas e textos estão em `perguntas.js`.

## Técnica

Sem compilação. As decisões passam por um canal Realtime temporário do Supabase e nada é escrito na base de dados.
Sintaxe até ES2019 e CSS sem funções recentes (Safari 13.1, Chrome 80). Só se animam `transform` e `opacity`.
