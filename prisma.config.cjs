require('dotenv/config')
const { defineConfig } = require('prisma/config')

module.exports = defineConfig({
  datasource: {
    url: process.env.DATABASE_URL,
  },
  generator: {
    client: {
      provider: 'prisma-client-js',
      previewFeatures: ['nativeDistinct'],
    },
  },
})
