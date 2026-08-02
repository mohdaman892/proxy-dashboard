import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import express from 'express';
import cors from 'cors';

const typeDefs = `#graphql
  type Product {
    id: ID!
    name: String!
    price: Float!
    category: String!
    inStock: Boolean!
  }
  type Query {
    products: [Product!]!
    product(id: ID!): Product
  }
`;

const products = [
  { id: "1", name: "MacBook Pro", price: 2499.99, category: "Electronics", inStock: true },
  { id: "2", name: "AirPods Pro", price: 249.99, category: "Electronics", inStock: true },
  { id: "3", name: "Standing Desk", price: 599.99, category: "Furniture", inStock: false },
];

const resolvers = {
  Query: {
    products: () => products,
    product: (_, { id }) => products.find(p => p.id === id),
  },
};

const app = express();
const server = new ApolloServer({ typeDefs, resolvers });
await server.start();

app.use(cors());
app.use(express.json());

// Health endpoint — MUST be registered before Apollo middleware
// Envoy sends /graphql/health (no prefix stripping for GraphQL routes)
app.get('/health', (_, res) => res.json({ status: 'healthy', service: 'products-graphql' }));
app.get('/graphql/health', (_, res) => res.json({ status: 'healthy', service: 'products-graphql' }));

// GraphQL endpoint — Apollo Sandbox automatically serves at this path in browser
app.use('/graphql', expressMiddleware(server));

app.listen(4000, () => console.log('Products GraphQL running on :4000'));
