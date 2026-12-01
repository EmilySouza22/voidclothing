SET NAMES utf8mb4;
USE db_voidclothing;

INSERT IGNORE INTO categorias (nome, descricao) VALUES
  ('Moletons', 'Moletons e hoodies'),
  ('Camisetas', 'Camisetas'),
  ('Jaquetas', 'Jaquetas'),
  ('Calças', 'Calças');

INSERT IGNORE INTO colecoes (nome, descricao) VALUES
  ('Void', 'Drop I'),
  ('Eclipse', 'Coleção Eclipse'),
  ('Blue Flame', 'Coleção Blue Flame');

SET @moletons = (SELECT id FROM categorias WHERE nome = 'Moletons');
SET @camisetas = (SELECT id FROM categorias WHERE nome = 'Camisetas');
SET @jaquetas = (SELECT id FROM categorias WHERE nome = 'Jaquetas');
SET @calcas = (SELECT id FROM categorias WHERE nome = 'Calças');

SET @void = (SELECT id FROM colecoes WHERE nome = 'Void');
SET @eclipse = (SELECT id FROM colecoes WHERE nome = 'Eclipse');
SET @blue_flame = (SELECT id FROM colecoes WHERE nome = 'Blue Flame');

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Moletom Void Azul', 'Moletom da coleção Void.', 299.90, NULL, 'https://res.cloudinary.com/irshq129/image/upload/v1796141959/voidclothing/produtos/x6rvx7cpoo9lb7emgakw.png', @moletons, @void, 'unissex', NOW() - INTERVAL 90 DAY);
SET @p1 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Camiseta Void Eclipse', 'Camiseta da coleção Eclipse.', 149.90, 119.90, 'https://res.cloudinary.com/irshq129/image/upload/v1796143365/voidclothing/produtos/kx3vt9mn7zjkuwehsdqg.png', @camisetas, @eclipse, 'unissex', NOW() - INTERVAL 10 DAY);
SET @p2 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Jaqueta Blue Flame', 'Jaqueta da coleção Blue Flame.', 459.90, NULL, 'https://res.cloudinary.com/irshq129/image/upload/v1796143562/voidclothing/produtos/dtwyaom7xgbnevnvezxn.png', @jaquetas, @blue_flame, 'masculino', NOW() - INTERVAL 5 DAY);
SET @p3 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Calça Cargo Void Preta', 'Calça cargo da coleção Void.', 329.90, NULL, 'https://res.cloudinary.com/irshq129/image/upload/v1796143640/voidclothing/produtos/lyv4ei2kag9yqnnuukgu.png', @calcas, @void, 'masculino', NOW() - INTERVAL 60 DAY);
SET @p4 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Moletom Inferno Vermelho', 'Moletom da coleção Eclipse.', 319.90, NULL, 'https://res.cloudinary.com/irshq129/image/upload/v1796141985/voidclothing/produtos/bowdwgmrvlfmeko3mqaw.png', @moletons, @eclipse, 'unissex', NOW() - INTERVAL 3 DAY);
SET @p5 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Camiseta Espiritual Off-White', 'Camiseta da coleção Void.', 159.90, NULL, 'https://res.cloudinary.com/irshq129/image/upload/v1796142349/voidclothing/produtos/uej1zeduqfbptopexumv.png', @camisetas, @void, 'feminino', NOW() - INTERVAL 45 DAY);
SET @p6 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Hoodie Void Verde', 'Hoodie da coleção Blue Flame.', 299.90, 249.90, 'https://res.cloudinary.com/irshq129/image/upload/v1796143487/voidclothing/produtos/qehxzagzpg1mtx4ojxyo.png', @moletons, @blue_flame, 'unissex', NOW() - INTERVAL 2 DAY);
SET @p7 = LAST_INSERT_ID();

INSERT INTO produtos (nome, descricao, preco, preco_promocional, imagem_url, categoria_id, colecao_id, genero, criado_em)
VALUES ('Camiseta Void Grafite', 'Camiseta da coleção Eclipse.', 139.90, NULL, 'https://res.cloudinary.com/irshq129/image/upload/v1796143270/voidclothing/produtos/dsg9mnkau0zr38p6fpab.png', @camisetas, @eclipse, 'feminino', NOW() - INTERVAL 1 DAY);
SET @p8 = LAST_INSERT_ID();

INSERT INTO produto_variacoes (produto_id, tamanho, cor, cor_hex, estoque) VALUES
  (@p1, 'P', 'Azul', '#1F3A8A', 8), (@p1, 'M', 'Azul', '#1F3A8A', 12), (@p1, 'G', 'Azul', '#1F3A8A', 10), (@p1, 'GG', 'Azul', '#1F3A8A', 4),
  (@p2, 'P', 'Preto', '#111111', 15), (@p2, 'M', 'Preto', '#111111', 20), (@p2, 'G', 'Preto', '#111111', 18), (@p2, 'GG', 'Preto', '#111111', 6),
  (@p3, 'M', 'Azul', '#1F3A8A', 5), (@p3, 'G', 'Azul', '#1F3A8A', 7), (@p3, 'GG', 'Azul', '#1F3A8A', 3),
  (@p4, 'P', 'Preto', '#111111', 6), (@p4, 'M', 'Preto', '#111111', 9), (@p4, 'G', 'Preto', '#111111', 9), (@p4, 'GG', 'Preto', '#111111', 2),
  (@p5, 'P', 'Vermelho', '#B91C1C', 4), (@p5, 'M', 'Vermelho', '#B91C1C', 8), (@p5, 'G', 'Vermelho', '#B91C1C', 6),
  (@p6, 'P', 'Off-White', '#F2EFE6', 10), (@p6, 'M', 'Off-White', '#F2EFE6', 14), (@p6, 'G', 'Off-White', '#F2EFE6', 12), (@p6, 'GG', 'Off-White', '#F2EFE6', 5),
  (@p7, 'M', 'Verde', '#2F6B3A', 6), (@p7, 'G', 'Verde', '#2F6B3A', 6), (@p7, 'GG', 'Verde', '#2F6B3A', 2),
  (@p8, 'P', 'Grafite', '#4A4A4A', 0), (@p8, 'M', 'Grafite', '#4A4A4A', 0), (@p8, 'G', 'Grafite', '#4A4A4A', 0);