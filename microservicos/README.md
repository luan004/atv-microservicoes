# Microserviços com Node.js

Projeto didático com microserviços em Node.js, persistência em PostgreSQL e MongoDB e uma entrada única por API Gateway.

## Arquitetura

```mermaid
flowchart TB
    Cliente["Cliente REST"] --> Gateway["API Gateway :3000"]
    Gateway -->|/produtos| Produtos["Produtos :3001"]
    Gateway -->|/pedidos| Pedidos["Pedidos :3002"]
    Gateway -->|/entregas| Entregas["Entregas :3004"]
    Pedidos -->|HTTP| Produtos
    Entregas -->|HTTP| Pedidos
    Produtos --> ProdutosDB[(produtos_db)]
    Pedidos --> PedidosDB[(pedidos_db)]
    Entregas --> EntregasDB[(entregas_db)]
```

## Estrutura

```text
microservicos/
├── gateway/
├── produtos/
├── pedidos/
├── entregas/
├── banco/
│   └── init.sql
├── docker-compose.yml
└── README.md
```

## Tecnologias

- Node.js;
- Express;
- Axios;
- PostgreSQL;
- MongoDB e Mongoose;
- Docker e Docker Compose.

## Executar

Com o Docker Desktop iniciado, execute na raiz do projeto:

```bash
docker compose up --build
```

Para encerrar:

```bash
docker compose down
```

Para apagar também os volumes e recriar os bancos:

```bash
docker compose down -v
```

## Endereços

| Serviço | Endereço |
| --- | --- |
| API Gateway | `http://localhost:3000` |
| Produtos | `http://localhost:3001` |
| Pedidos | `http://localhost:3002` |
| Entregas | `http://localhost:3004` |
| PostgreSQL | `localhost:5432` |
| MongoDB | `localhost:27017` |

O acesso principal deve ser realizado pelo API Gateway, na porta `3000`.

## Requisições

### Criar produto

```http
POST http://localhost:3000/produtos
Content-Type: application/json

{
  "nome": "Teclado",
  "preco": 150
}
```

### Listar produtos

```http
GET http://localhost:3000/produtos
```

### Buscar produto

```http
GET http://localhost:3000/produtos/1
```

### Criar pedido

```http
POST http://localhost:3000/pedidos
Content-Type: application/json

{
  "produtoId": 1,
  "quantidade": 2
}
```

### Listar pedidos

```http
GET http://localhost:3000/pedidos
```

### Buscar pedido

```http
GET http://localhost:3000/pedidos/1
```

### Criar entrega

```http
POST http://localhost:3000/entregas
Content-Type: application/json

{
  "pedido_id": "1",
  "endereco": "Rua das Flores, 100"
}
```

### Atualizar status da entrega

```http
PUT http://localhost:3000/entregas/ID_DA_ENTREGA/status
Content-Type: application/json

{
  "status": "EM_TRANSITO"
}
```

## Bancos de dados

Os dois microserviços utilizam bancos separados na mesma instância PostgreSQL:

- `produtos_db`: dados do serviço de Produtos;
- `pedidos_db`: dados do serviço de Pedidos.

O campo `produto_id` armazenado em Pedidos é uma referência lógica. Não existe chave estrangeira entre os dois bancos.

O serviço de Entregas utiliza o banco MongoDB `entregas_db`. O campo `pedido_id` é uma referência lógica validada pela API de Pedidos antes do cadastro.
