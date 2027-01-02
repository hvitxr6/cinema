DELETE FROM agenda WHERE id IN ('hpep3','hpep4','hpep5','hpep6','hpep7','hpep8') AND NOT EXISTS (SELECT 1 FROM vou WHERE vou.sessao=agenda.id);
INSERT OR IGNORE INTO agenda (id,titulo,info,dura,quando,cor,criada,sinopse,generos,flyer,trailer) VALUES ('hp','Harry Potter','Série, temporada 1','',NULL,'#F0C56E',10,'','Fantasia, aventura e drama','/flyers/harry-potter.jpg','16V2-AIFDls');
