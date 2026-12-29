# Do esquisso ao saldo

Jogo de perguntas da NOVA. Ecrã grande: `jogo/?ecra`. Telemóveis: código QR no ecrã.

- `perguntas.js`: perguntas, respostas, explicações, nomes e equipas. Para mudar conteúdo, basta este ficheiro.
- `simbolos.js`: símbolos sorteados.
- `jogo.js`, `jogo.css`: funcionamento e aspeto.
- Os telemóveis falam com o ecrã por um canal Supabase Realtime temporário. Não há tabelas nem escrita na base de dados.
- Ensaio num só computador, sem internet: abrir `?ecra&local` e, noutros separadores, `?s=CÓDIGO&local`.
