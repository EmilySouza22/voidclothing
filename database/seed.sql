SET NAMES utf8mb4;
USE db_voidclothing;
INSERT INTO usuarios (nome, email, senha_hash, telefone, perfil, cargo)
VALUES (
        'Rafael Void',
        'admin@voidclothing.com',
        '$2b$10$yGj2qAjHBe5ZSjcT3fOz6.gt1lChpw1X5qqoprlE1cnNt5bG.bpAa',
        '48999990001',
        'admin',
        'direcao'
    ),
    (
        'Julia Costa',
        'funcionario@voidclothing.com',
        '$2b$10$aE6q27kgB0qpYkzAtUeTvu4ieDRemFhBqFzZKQ0P74O3f1lpXyEBO',
        '48999990002',
        'funcionario',
        'vendas'
    ),
    (
        'Lucas Almeida',
        'lucas@email.com',
        '$2b$10$jnGsCYkZk6Z/He7ErPLUceXvtZr.wl.w/OpsIoUn6VPa3Hn1.p1/e',
        '48999990003',
        'cliente',
        NULL
    ),
    (
        'Marina Silva',
        'marina@email.com',
        '$2b$10$eOv.ZCVvDi7g1QbVjn6QcuayfmFVFO0weGyIUR9BmN8zYN4EToHre',
        '48999990004',
        'cliente',
        NULL
    ),
    (
        'Pedro Santos',
        'pedro@email.com',
        '$2b$10$FfFsBUKGvLvcdyVhNIwb2OzmX4RJFow0vXsDehFyTMaOx6AUUoFZe',
        '48999990005',
        'cliente',
        NULL
    ),
    (
        'Bruno Ramos',
        'financeiro@voidclothing.com',
        '$2b$10$3SH4Ve.tvQefM0tMa52dGexJeVM3DOuZRXuPCCNuApCrjE1mlHI7K',
        '48999990006',
        'funcionario',
        'financeiro'
    ),
    (
        'Carla Nunes',
        'estoque@voidclothing.com',
        '$2b$10$.RteeUXyaWcy.4/TIY9O6eeDWrKAz3sp7zuzWNrFHHaDC0inuvzhW',
        '48999990007',
        'funcionario',
        'estoque'
    ),
    (
        'Diego Lima',
        'marketing@voidclothing.com',
        '$2b$10$YrMd9GgWCN9DptqIK5JdROphNRJD8KtAMv7ChoPj/2vncccQcbQ76',
        '48999990008',
        'funcionario',
        'marketing'
    );
INSERT INTO enderecos (
        usuario_id,
        cep,
        logradouro,
        numero,
        complemento,
        bairro,
        cidade,
        estado,
        principal
    )
VALUES (
        3,
        '88010400',
        'Rua Felipe Schmidt',
        '120',
        'Apto 302',
        'Centro',
        'Florianópolis',
        'SC',
        TRUE
    ),
    (
        3,
        '88036000',
        'Rua Lauro Linhares',
        '800',
        NULL,
        'Trindade',
        'Florianópolis',
        'SC',
        FALSE
    ),
    (
        4,
        '01310100',
        'Avenida Paulista',
        '1500',
        'Sala 12',
        'Bela Vista',
        'São Paulo',
        'SP',
        TRUE
    ),
    (
        5,
        '80010000',
        'Rua XV de Novembro',
        '300',
        NULL,
        'Centro',
        'Curitiba',
        'PR',
        TRUE
    );
INSERT INTO categorias (nome, descricao)
VALUES (
        'Camisetas',
        'Camisetas oversized, boxy e básicas'
    ),
    ('Moletons', 'Hoodies e crewnecks'),
    ('Calças', 'Cargos, joggers e modelagens amplas'),
    ('Jaquetas', 'Jaquetas e sobreposições'),
    ('Bonés e Gorros', 'Acessórios de cabeça'),
    ('Acessórios', 'Ecobags e complementos');
SET @camisetas = (
        SELECT id
        FROM categorias
        WHERE nome = 'Camisetas'
    );
SET @moletons = (
        SELECT id
        FROM categorias
        WHERE nome = 'Moletons'
    );
SET @calcas = (
        SELECT id
        FROM categorias
        WHERE nome = 'Calças'
    );
SET @jaquetas = (
        SELECT id
        FROM categorias
        WHERE nome = 'Jaquetas'
    );
SET @bones = (
        SELECT id
        FROM categorias
        WHERE nome = 'Bonés e Gorros'
    );
SET @acessorios = (
        SELECT id
        FROM categorias
        WHERE nome = 'Acessórios'
    );
INSERT INTO colecoes (
        nome,
        descricao,
        ativa,
        capa_url,
        ordem,
        destaque
    )
VALUES (
        'Neon',
        'Peças de alto contraste e brilho urbano.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156296/colecao-neon.webp',
        1,
        TRUE
    ),
    (
        'Oroboros',
        'Drop conceitual com estampas em ciclo.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156361/colecao-oroboros.png',
        2,
        TRUE
    ),
    (
        'Ghost',
        'Tons esfumaçados e pegada minimalista.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156294/colecao-ghost.webp',
        3,
        TRUE
    ),
    (
        'Blue Flame',
        'Azuis intensos e grafismos elétricos.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156294/colecao-blue-flame.png',
        4,
        TRUE
    ),
    (
        'Green',
        'Verdes profundos da linha de inverno.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156294/colecao-green.png',
        5,
        TRUE
    ),
    (
        'Elisyum',
        'Coleção etérea em preto e branco.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156294/colecao-elisyum.webp',
        6,
        TRUE
    ),
    (
        'Instinct',
        'Streetwear cru com estampas tribais.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156294/colecao-instinct.png',
        7,
        TRUE
    ),
    (
        'Void',
        'A linha-assinatura da marca.',
        TRUE,
        'https://res.cloudinary.com/fe85effj/image/upload/v1796156496/colecao-void.png',
        8,
        TRUE
    );
SET @neon = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Neon'
    );
SET @oroboros = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Oroboros'
    );
SET @ghost = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Ghost'
    );
SET @blue_flame = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Blue Flame'
    );
SET @green = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Green'
    );
SET @elisyum = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Elisyum'
    );
SET @instinct = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Instinct'
    );
SET @void = (
        SELECT id
        FROM colecoes
        WHERE nome = 'Void'
    );
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Moletom Void Azul',
        'Moletom pesado da coleção Blue Flame, com estampa elétrica.',
        299.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796141959/voidclothing/produtos/x6rvx7cpoo9lb7emgakw.png',
        @moletons,
        @blue_flame,
        'unissex',
        NOW() - INTERVAL 90 DAY
    );
SET @p1 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Camiseta Void Eclipse',
        'Camiseta oversized da coleção Elisyum.',
        149.90,
        119.90,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143365/voidclothing/produtos/kx3vt9mn7zjkuwehsdqg.png',
        @camisetas,
        @elisyum,
        'unissex',
        NOW() - INTERVAL 10 DAY
    );
SET @p2 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Jaqueta Blue Flame',
        'Jaqueta de corte amplo da coleção Blue Flame.',
        459.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143562/voidclothing/produtos/dtwyaom7xgbnevnvezxn.png',
        @jaquetas,
        @blue_flame,
        'masculino',
        NOW() - INTERVAL 5 DAY
    );
SET @p3 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Calça Cargo Void Preta',
        'Calça cargo em sarja da coleção Void.',
        329.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143640/voidclothing/produtos/lyv4ei2kag9yqnnuukgu.png',
        @calcas,
        @void,
        'masculino',
        NOW() - INTERVAL 60 DAY
    );
SET @p4 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Moletom Inferno Vermelho',
        'Moletom flanelado da coleção Instinct.',
        319.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796141985/voidclothing/produtos/bowdwgmrvlfmeko3mqaw.png',
        @moletons,
        @instinct,
        'unissex',
        NOW() - INTERVAL 3 DAY
    );
SET @p5 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Camiseta Espiritual Off-White',
        'Camiseta leve da coleção Ghost.',
        159.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142349/voidclothing/produtos/uej1zeduqfbptopexumv.png',
        @camisetas,
        @ghost,
        'feminino',
        NOW() - INTERVAL 45 DAY
    );
SET @p6 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Hoodie Void Verde',
        'Hoodie da coleção Green, com capuz duplo.',
        299.90,
        249.90,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143487/voidclothing/produtos/qehxzagzpg1mtx4ojxyo.png',
        @moletons,
        @green,
        'unissex',
        NOW() - INTERVAL 2 DAY
    );
SET @p7 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Camiseta Void Grafite',
        'Camiseta da coleção Neon, com grafismo frontal.',
        139.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143270/voidclothing/produtos/dsg9mnkau0zr38p6fpab.png',
        @camisetas,
        @neon,
        'feminino',
        NOW() - INTERVAL 1 DAY
    );
SET @p8 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Camiseta Oversized Void Preta',
        'Camiseta oversized em algodão 100%, gola reforçada e estampa minimalista nas costas.',
        149.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143162/voidclothing/produtos/ysc4vnc3enymal4rijjj.png',
        @camisetas,
        @void,
        'unissex',
        NOW() - INTERVAL 40 DAY
    );
SET @p9 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Camiseta Boxy Logo Branca',
        'Camiseta boxy de corte reto com logo Void bordado no peito.',
        129.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142972/voidclothing/produtos/p9vg0ggmdfy93qvbtuwv.png',
        @camisetas,
        @ghost,
        'unissex',
        NOW() - INTERVAL 35 DAY
    );
SET @p10 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Moletom Hoodie Void Preto',
        'Hoodie pesado em moletom flanelado, capuz duplo e bolso canguru.',
        279.90,
        249.90,
        'https://res.cloudinary.com/irshq129/image/upload/v1796143077/voidclothing/produtos/zadzx8hcnc6leqaotzps.png',
        @moletons,
        @void,
        'unissex',
        NOW() - INTERVAL 20 DAY
    );
SET @p11 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Moletom Crewneck Cinza',
        'Crewneck cinza mescla com modelagem ampla e punhos canelados.',
        239.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142637/voidclothing/produtos/uqxjhyyhto9hpq43lxvm.jpg',
        @moletons,
        @elisyum,
        'unissex',
        NOW() - INTERVAL 50 DAY
    );
SET @p12 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Calça Jogger Cinza',
        'Jogger em moletom leve com cós elástico e cordão.',
        199.90,
        179.90,
        'https://res.cloudinary.com/irshq129/image/upload/v1796141926/voidclothing/produtos/cm1hgw5rbcy1g96hpes7.png',
        @calcas,
        @neon,
        'masculino',
        NOW() - INTERVAL 15 DAY
    );
SET @p13 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Boné Dad Hat Preto',
        'Boné aba curva com ajuste traseiro e logo bordado.',
        99.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142706/voidclothing/produtos/avme3pxwdctfvkbafiby.png',
        @bones,
        @oroboros,
        'unissex',
        NOW() - INTERVAL 8 DAY
    );
SET @p14 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Gorro Beanie Void Cinza',
        'Gorro em tricô canelado com etiqueta Void.',
        79.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142904/voidclothing/produtos/pwhxik9j1edtawwosiib.png',
        @bones,
        @oroboros,
        'unissex',
        NOW() - INTERVAL 6 DAY
    );
SET @p15 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Ecobag Void Preta',
        'Ecobag em lona resistente com estampa em serigrafia.',
        59.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142230/voidclothing/produtos/vmkrfyd1zgkryfiaqrjx.jpg',
        @acessorios,
        @instinct,
        'unissex',
        NOW() - INTERVAL 4 DAY
    );
SET @p16 = LAST_INSERT_ID();
INSERT INTO produtos (
        nome,
        descricao,
        preco,
        preco_promocional,
        imagem_url,
        categoria_id,
        colecao_id,
        genero,
        criado_em
    )
VALUES (
        'Calça Cargo Preta',
        'Calça cargo em sarja com bolsos laterais e barra ajustável.',
        259.90,
        NULL,
        'https://res.cloudinary.com/irshq129/image/upload/v1796142108/voidclothing/produtos/ervlwkip8qafnn0fd6g3.png',
        @calcas,
        @green,
        'masculino',
        NOW() - INTERVAL 70 DAY
    );
SET @p17 = LAST_INSERT_ID();
INSERT INTO produto_variacoes (produto_id, tamanho, cor, cor_hex, estoque)
VALUES (@p1, 'P', 'Azul', '#1F3A8A', 8),
    (@p1, 'M', 'Azul', '#1F3A8A', 12),
    (@p1, 'G', 'Azul', '#1F3A8A', 10),
    (@p1, 'GG', 'Azul', '#1F3A8A', 4),
    (@p2, 'P', 'Preto', '#111111', 15),
    (@p2, 'M', 'Preto', '#111111', 20),
    (@p2, 'G', 'Preto', '#111111', 18),
    (@p2, 'GG', 'Preto', '#111111', 6),
    (@p3, 'M', 'Azul', '#1F3A8A', 5),
    (@p3, 'G', 'Azul', '#1F3A8A', 7),
    (@p3, 'GG', 'Azul', '#1F3A8A', 3),
    (@p4, 'P', 'Preto', '#111111', 6),
    (@p4, 'M', 'Preto', '#111111', 9),
    (@p4, 'G', 'Preto', '#111111', 9),
    (@p4, 'GG', 'Preto', '#111111', 2),
    (@p5, 'P', 'Vermelho', '#B91C1C', 4),
    (@p5, 'M', 'Vermelho', '#B91C1C', 8),
    (@p5, 'G', 'Vermelho', '#B91C1C', 6),
    (@p6, 'P', 'Off-White', '#F2EFE6', 10),
    (@p6, 'M', 'Off-White', '#F2EFE6', 14),
    (@p6, 'G', 'Off-White', '#F2EFE6', 12),
    (@p6, 'GG', 'Off-White', '#F2EFE6', 5),
    (@p7, 'M', 'Verde', '#2F6B3A', 6),
    (@p7, 'G', 'Verde', '#2F6B3A', 6),
    (@p7, 'GG', 'Verde', '#2F6B3A', 2),
    (@p8, 'P', 'Grafite', '#4A4A4A', 0),
    (@p8, 'M', 'Grafite', '#4A4A4A', 0),
    (@p8, 'G', 'Grafite', '#4A4A4A', 0),
    (@p9, 'P', 'Preto', '#111111', 10),
    (@p9, 'M', 'Preto', '#111111', 15),
    (@p9, 'G', 'Preto', '#111111', 12),
    (@p9, 'GG', 'Preto', '#111111', 6),
    (@p10, 'P', 'Branco', '#F5F5F5', 8),
    (@p10, 'M', 'Branco', '#F5F5F5', 10),
    (@p10, 'G', 'Branco', '#F5F5F5', 7),
    (@p11, 'P', 'Preto', '#111111', 3),
    (@p11, 'M', 'Preto', '#111111', 5),
    (@p11, 'G', 'Preto', '#111111', 8),
    (@p11, 'GG', 'Preto', '#111111', 4),
    (@p12, 'M', 'Cinza', '#8C8C8C', 6),
    (@p12, 'G', 'Cinza', '#8C8C8C', 9),
    (@p12, 'GG', 'Cinza', '#8C8C8C', 5),
    (@p13, '38', 'Cinza', '#8C8C8C', 5),
    (@p13, '40', 'Cinza', '#8C8C8C', 6),
    (@p13, '42', 'Cinza', '#8C8C8C', 4),
    (@p14, 'Único', 'Preto', '#111111', 20),
    (@p15, 'Único', 'Cinza', '#8C8C8C', 18),
    (@p16, 'Único', 'Preto', '#111111', 30),
    (@p17, '38', 'Preto', '#111111', 4),
    (@p17, '40', 'Preto', '#111111', 7),
    (@p17, '42', 'Preto', '#111111', 6),
    (@p17, '44', 'Preto', '#111111', 3);
INSERT INTO carrinho_itens (usuario_id, variacao_id, quantidade)
VALUES (3, 7, 1),
    (5, 12, 2);
INSERT INTO pedidos (
        cliente_id,
        endereco_id,
        subtotal,
        frete,
        total,
        status,
        codigo_rastreio,
        criado_em,
        separado_em,
        enviado_em,
        entregue_em
    )
VALUES (
        3,
        1,
        419.80,
        19.90,
        439.70,
        'entregue',
        'VD100000001BR',
        '2026-10-05 14:20:00',
        '2026-10-06 09:00:00',
        '2026-10-06 15:00:00',
        '2026-10-09 11:30:00'
    ),
    (
        4,
        3,
        389.80,
        24.90,
        414.70,
        'enviado',
        'VD100000002BR',
        '2026-11-02 10:45:00',
        '2026-11-03 09:00:00',
        '2026-11-03 16:00:00',
        NULL
    ),
    (
        5,
        4,
        219.70,
        29.90,
        249.60,
        'aguardando_pagamento',
        NULL,
        '2026-11-08 16:10:00',
        NULL,
        NULL,
        NULL
    ),
    (
        4,
        3,
        239.90,
        24.90,
        264.80,
        'cancelado',
        NULL,
        '2026-10-20 09:30:00',
        NULL,
        NULL,
        NULL
    );
INSERT INTO pedido_itens (
        pedido_id,
        variacao_id,
        quantidade,
        preco_unitario,
        preco_original
    )
VALUES (1, 6, 2, 119.90, 149.90),
    (1, 33, 1, 179.90, 179.90),
    (2, 5, 1, 129.90, 129.90),
    (2, 48, 1, 259.90, 259.90),
    (3, 44, 1, 99.90, 99.90),
    (3, 46, 2, 59.90, 59.90),
    (4, 40, 1, 239.90, 239.90);
INSERT INTO pagamentos (
        pedido_id,
        metodo,
        status,
        valor,
        pago_em,
        criado_em,
        confirmado_por
    )
VALUES (
        1,
        'pix',
        'aprovado',
        439.70,
        '2026-10-05 14:22:00',
        '2026-10-05 14:20:00',
        6
    ),
    (
        2,
        'cartao_credito',
        'aprovado',
        414.70,
        '2026-11-02 10:46:00',
        '2026-11-02 10:45:00',
        6
    ),
    (
        3,
        'pix',
        'pendente',
        249.60,
        NULL,
        '2026-11-08 16:10:00',
        NULL
    ),
    (
        4,
        'cartao_credito',
        'recusado',
        264.80,
        NULL,
        '2026-10-20 09:30:00',
        NULL
    );