CREATE TABLE IF NOT EXISTS config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pessoas (id TEXT PRIMARY KEY, nome TEXT NOT NULL, foto TEXT, criada INTEGER NOT NULL, vista INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessoes (hash TEXT PRIMARY KEY, pessoa TEXT NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE, expira INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessoes_pessoa ON sessoes(pessoa);
CREATE TABLE IF NOT EXISTS ingressos (cod TEXT PRIMARY KEY, pessoa TEXT NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE, sessao TEXT NOT NULL, dados TEXT NOT NULL, mudou INTEGER NOT NULL, UNIQUE(pessoa, sessao));
CREATE TABLE IF NOT EXISTS roletas (id TEXT PRIMARY KEY, nome TEXT NOT NULL, temp INTEGER NOT NULL DEFAULT 0, dados TEXT NOT NULL, criada INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS passes (pessoa TEXT PRIMARY KEY REFERENCES pessoas(id) ON DELETE CASCADE, gira INTEGER NOT NULL DEFAULT 0, poe INTEGER NOT NULL DEFAULT 0, cabine INTEGER NOT NULL DEFAULT 0);
INSERT INTO roletas SELECT 'filmes','Filmes',0,coalesce((SELECT valor FROM config WHERE chave='roleta'),'{"itens":[],"giro":null}'),1 WHERE NOT EXISTS (SELECT 1 FROM roletas);
CREATE TABLE IF NOT EXISTS agenda (id TEXT PRIMARY KEY, titulo TEXT NOT NULL, info TEXT NOT NULL DEFAULT '', dura TEXT NOT NULL DEFAULT '', quando INTEGER, cor TEXT NOT NULL, criada INTEGER NOT NULL, sinopse TEXT NOT NULL DEFAULT '', generos TEXT NOT NULL DEFAULT '', flyer TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS vou (sessao TEXT NOT NULL REFERENCES agenda(id) ON DELETE CASCADE, pessoa TEXT NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE, b INTEGER NOT NULL DEFAULT 0, c INTEGER NOT NULL DEFAULT 0, quando INTEGER NOT NULL, PRIMARY KEY (sessao, pessoa));
CREATE TABLE IF NOT EXISTS flyers (sessao TEXT PRIMARY KEY REFERENCES agenda(id) ON DELETE CASCADE, img TEXT NOT NULL);
INSERT INTO agenda SELECT * FROM (SELECT 'hpep2','Harry Potter','Episódio 2: O Chapéu Seletor','1h06',1798846200000,'#F0C56E',1,'Harry conhece o Beco Diagonal, escolhe a varinha e embarca para Hogwarts. Lá, o Chapéu Seletor decide em qual casa cada aluno novo vai ficar.','Fantasia, aventura e drama','/flyers/harry-potter-ep2.jpg' UNION ALL SELECT 'duna','Duna','Filme, parte 1','2h35',NULL,'#E8A15B',2,'A família de Paul Atreides assume Arrakis, um planeta de areia onde existe a especiaria mais valiosa do universo. Todo mundo quer o controle dela, e o deserto tem os próprios perigos.','Ficção científica, aventura e drama','' UNION ALL SELECT 'odisseia','A Odisseia','Filme','2h52',NULL,'#7FB4E0',3,'Depois da guerra de Troia, Odisseu só quer voltar para casa. No caminho, encara o mar, monstros e deuses, enquanto a família dele espera em Ítaca.','Aventura, ação e drama','') WHERE NOT EXISTS (SELECT 1 FROM agenda);
CREATE TABLE IF NOT EXISTS bonecos (pessoa TEXT PRIMARY KEY REFERENCES pessoas(id) ON DELETE CASCADE, b INTEGER NOT NULL, c INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS series (id TEXT PRIMARY KEY, nome TEXT NOT NULL, temp INTEGER NOT NULL DEFAULT 1, total INTEGER NOT NULL, criada INTEGER NOT NULL);
INSERT INTO series SELECT 'hp1','Harry Potter',1,8,1 WHERE NOT EXISTS (SELECT 1 FROM series);
CREATE TABLE IF NOT EXISTS pontos (pessoa TEXT PRIMARY KEY REFERENCES pessoas(id) ON DELETE CASCADE, saldo INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, ultimo INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS jogadas (cod TEXT PRIMARY KEY, pessoa TEXT NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE, tipo TEXT NOT NULL, preco INTEGER NOT NULL, quando INTEGER NOT NULL, usada INTEGER NOT NULL DEFAULT 0, marca TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS jogadas_usada ON jogadas(usada);
CREATE TABLE IF NOT EXISTS fotos (cod TEXT PRIMARY KEY, img TEXT NOT NULL, quando INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS titulos (pessoa TEXT PRIMARY KEY REFERENCES pessoas(id) ON DELETE CASCADE, k TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS banidos (pessoa TEXT PRIMARY KEY, nome TEXT NOT NULL, quando INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS tirados (pessoa TEXT NOT NULL, sessao TEXT NOT NULL, quando INTEGER NOT NULL, PRIMARY KEY (pessoa, sessao));

ALTER TABLE agenda ADD COLUMN trailer TEXT NOT NULL DEFAULT '';
