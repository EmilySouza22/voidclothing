DROP DATABASE IF EXISTS db_voidclothing;
CREATE DATABASE db_voidclothing CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE db_voidclothing;
CREATE TABLE usuarios (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    telefone VARCHAR(20) NULL,
    perfil ENUM('cliente', 'funcionario', 'admin') NOT NULL DEFAULT 'cliente',
    cargo ENUM(
        'direcao',
        'financeiro',
        'estoque',
        'vendas',
        'marketing'
    ) NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    consentimento_em DATETIME NULL,
    versao_token INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT uq_usuarios_email UNIQUE (email),
    CONSTRAINT chk_usuarios_cargo CHECK (
        (
            perfil = 'cliente'
            AND cargo IS NULL
        )
        OR (
            perfil = 'admin'
            AND cargo = 'direcao'
        )
        OR (
            perfil = 'funcionario'
            AND cargo IN ('financeiro', 'estoque', 'vendas', 'marketing')
        )
    )
);
CREATE TABLE enderecos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    cep CHAR(8) NOT NULL,
    logradouro VARCHAR(150) NOT NULL,
    numero VARCHAR(10) NOT NULL,
    complemento VARCHAR(80) NULL,
    bairro VARCHAR(80) NOT NULL,
    cidade VARCHAR(80) NOT NULL,
    estado CHAR(2) NOT NULL,
    principal BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    CONSTRAINT fk_enderecos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
);
CREATE TABLE categorias (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(60) NOT NULL,
    descricao VARCHAR(255) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_categorias_nome UNIQUE (nome)
);
CREATE TABLE colecoes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(60) NOT NULL,
    descricao VARCHAR(255) NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    capa_url VARCHAR(255) NULL,
    ordem INT UNSIGNED NOT NULL DEFAULT 0,
    destaque BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    CONSTRAINT uq_colecoes_nome UNIQUE (nome)
);
CREATE TABLE produtos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(120) NOT NULL,
    descricao TEXT NOT NULL,
    preco DECIMAL(10, 2) NOT NULL,
    preco_promocional DECIMAL(10, 2) NULL,
    imagem_url VARCHAR(255) NULL,
    categoria_id INT UNSIGNED NOT NULL,
    colecao_id INT UNSIGNED NULL,
    genero ENUM('masculino', 'feminino', 'unissex') NOT NULL DEFAULT 'unissex',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_produtos_preco CHECK (preco >= 0),
    CONSTRAINT chk_produtos_promo CHECK (
        preco_promocional IS NULL
        OR (
            preco_promocional >= 0
            AND preco_promocional <= preco
        )
    ),
    CONSTRAINT fk_produtos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id),
    CONSTRAINT fk_produtos_colecao FOREIGN KEY (colecao_id) REFERENCES colecoes (id)
);
CREATE TABLE produto_variacoes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    produto_id INT UNSIGNED NOT NULL,
    tamanho VARCHAR(10) NOT NULL,
    cor VARCHAR(30) NOT NULL,
    cor_hex CHAR(7) NULL,
    estoque INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT uq_variacao UNIQUE (produto_id, tamanho, cor),
    CONSTRAINT chk_variacoes_cor_hex CHECK (
        cor_hex IS NULL
        OR cor_hex REGEXP '^#[0-9A-Fa-f]{6}$'
    ),
    CONSTRAINT fk_variacoes_produto FOREIGN KEY (produto_id) REFERENCES produtos (id)
);
CREATE TABLE carrinho_itens (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    variacao_id INT UNSIGNED NOT NULL,
    quantidade INT UNSIGNED NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    CONSTRAINT uq_carrinho UNIQUE (usuario_id, variacao_id),
    CONSTRAINT chk_carrinho_qtd CHECK (quantidade > 0),
    CONSTRAINT fk_carrinho_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_carrinho_variacao FOREIGN KEY (variacao_id) REFERENCES produto_variacoes (id) ON DELETE CASCADE
);
CREATE TABLE pedidos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    cliente_id INT UNSIGNED NOT NULL,
    endereco_id INT UNSIGNED NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    frete DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    status ENUM(
        'aguardando_pagamento',
        'pago',
        'em_separacao',
        'enviado',
        'entregue',
        'cancelado'
    ) NOT NULL DEFAULT 'aguardando_pagamento',
    codigo_rastreio VARCHAR(30) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    separado_em DATETIME NULL,
    enviado_em DATETIME NULL,
    entregue_em DATETIME NULL,
    cancelado_em DATETIME NULL,
    PRIMARY KEY (id),
    INDEX idx_pedidos_status (status),
    INDEX idx_pedidos_criado (criado_em),
    CONSTRAINT chk_pedidos_valores CHECK (
        subtotal >= 0
        AND frete >= 0
        AND total >= 0
    ),
    CONSTRAINT fk_pedidos_cliente FOREIGN KEY (cliente_id) REFERENCES usuarios (id),
    CONSTRAINT fk_pedidos_endereco FOREIGN KEY (endereco_id) REFERENCES enderecos (id)
);
CREATE TABLE pedido_itens (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pedido_id INT UNSIGNED NOT NULL,
    variacao_id INT UNSIGNED NOT NULL,
    quantidade INT UNSIGNED NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    preco_original DECIMAL(10, 2) NULL,
    PRIMARY KEY (id),
    CONSTRAINT chk_itens_qtd CHECK (quantidade > 0),
    CONSTRAINT chk_itens_preco CHECK (preco_unitario >= 0),
    CONSTRAINT fk_itens_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id),
    CONSTRAINT fk_itens_variacao FOREIGN KEY (variacao_id) REFERENCES produto_variacoes (id)
);
CREATE TABLE pagamentos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pedido_id INT UNSIGNED NOT NULL,
    metodo ENUM(
        'pix',
        'cartao_credito',
        'cartao_debito',
        'boleto'
    ) NOT NULL,
    status ENUM('pendente', 'aprovado', 'recusado', 'estornado') NOT NULL DEFAULT 'pendente',
    valor DECIMAL(10, 2) NOT NULL,
    pago_em DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmado_por INT UNSIGNED NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_pagamentos_pedido UNIQUE (pedido_id),
    CONSTRAINT chk_pagamentos_valor CHECK (valor >= 0),
    CONSTRAINT fk_pagamentos_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id),
    CONSTRAINT fk_pagamentos_confirmado_por FOREIGN KEY (confirmado_por) REFERENCES usuarios (id)
);
CREATE TABLE contato_mensagens (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telefone VARCHAR(11) NULL,
    mensagem VARCHAR(1000) NOT NULL,
    lida BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_contato_criado (criado_em)
);
CREATE TABLE favoritos (
    usuario_id INT UNSIGNED NOT NULL,
    produto_id INT UNSIGNED NOT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, produto_id),
    CONSTRAINT fk_favoritos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_favoritos_produto FOREIGN KEY (produto_id) REFERENCES produtos (id) ON DELETE CASCADE
);
CREATE TABLE registros_auditoria (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    acao VARCHAR(60) NOT NULL,
    entidade VARCHAR(40) NOT NULL,
    entidade_id INT UNSIGNED NULL,
    detalhes TEXT NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_auditoria_entidade (entidade, entidade_id),
    INDEX idx_auditoria_criado (criado_em),
    CONSTRAINT fk_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
);
CREATE TABLE fornecedores (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(120) NOT NULL,
    cnpj CHAR(14) NULL,
    contato VARCHAR(100) NULL,
    email VARCHAR(150) NULL,
    telefone VARCHAR(11) NULL,
    fornece VARCHAR(150) NULL,
    observacoes VARCHAR(1000) NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_fornecedores_cnpj UNIQUE (cnpj)
);
CREATE TABLE configuracoes (
    id TINYINT UNSIGNED NOT NULL DEFAULT 1,
    nome_loja VARCHAR(60) NOT NULL DEFAULT 'Void Clothing',
    cnpj CHAR(14) NULL,
    email_sac VARCHAR(150) NOT NULL DEFAULT 'sac@voidclothing.com.br',
    telefone VARCHAR(11) NULL,
    whatsapp VARCHAR(13) NULL,
    instagram_url VARCHAR(255) NULL,
    tiktok_url VARCHAR(255) NULL,
    x_url VARCHAR(255) NULL,
    frete_sudeste DECIMAL(10, 2) NOT NULL DEFAULT 19.90,
    frete_sul DECIMAL(10, 2) NOT NULL DEFAULT 24.90,
    frete_centro_oeste DECIMAL(10, 2) NOT NULL DEFAULT 29.90,
    frete_nordeste DECIMAL(10, 2) NOT NULL DEFAULT 34.90,
    frete_norte DECIMAL(10, 2) NOT NULL DEFAULT 39.90,
    frete_gratis_minimo DECIMAL(10, 2) NULL DEFAULT 249.90,
    atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    atualizado_por INT UNSIGNED NULL,
    PRIMARY KEY (id),
    CONSTRAINT chk_configuracoes_unica CHECK (id = 1),
    CONSTRAINT fk_configuracoes_usuario FOREIGN KEY (atualizado_por) REFERENCES usuarios (id)
);

INSERT INTO configuracoes (id, telefone, whatsapp)
VALUES (1, '99999999999', '5599999999999');

CREATE TABLE redefinicoes_senha (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expira_em DATETIME NOT NULL,
    usado_em DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_redefinicoes_token UNIQUE (token_hash),
    INDEX idx_redefinicoes_usuario (usuario_id, criado_em),
    CONSTRAINT fk_redefinicoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
);

CREATE TABLE solicitacoes_troca (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    cliente_id INT UNSIGNED NOT NULL,
    pedido_id INT UNSIGNED NOT NULL,
    pedido_item_id INT UNSIGNED NOT NULL,
    quantidade INT UNSIGNED NOT NULL,
    motivo ENUM('arrependimento', 'tamanho_cor', 'defeito') NOT NULL,
    tipo ENUM('troca', 'devolucao') NOT NULL,
    preferencia VARCHAR(80) NULL,
    descricao VARCHAR(500) NULL,
    status ENUM('em_analise', 'aprovada', 'recusada', 'concluida') NOT NULL DEFAULT 'em_analise',
    resposta VARCHAR(500) NULL,
    respondido_por INT UNSIGNED NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NULL,
    PRIMARY KEY (id),
    INDEX idx_trocas_cliente (cliente_id),
    INDEX idx_trocas_status (status),
    CONSTRAINT chk_trocas_qtd CHECK (quantidade > 0),
    CONSTRAINT fk_trocas_cliente FOREIGN KEY (cliente_id) REFERENCES usuarios (id),
    CONSTRAINT fk_trocas_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id),
    CONSTRAINT fk_trocas_item FOREIGN KEY (pedido_item_id) REFERENCES pedido_itens (id),
    CONSTRAINT fk_trocas_respondido_por FOREIGN KEY (respondido_por) REFERENCES usuarios (id)
);