import assert from 'node:assert/strict'
import SwaggerParser from '@apidevtools/swagger-parser'
import { parse } from 'yaml'

const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000'
const response = await fetch(new URL('/openapi.yaml', baseURL), { signal: AbortSignal.timeout(5000) })
assert.equal(response.status, 200)
const contract = await SwaggerParser.validate(parse(await response.text()), { resolve: { external: false } })
assert.equal(contract.openapi, '3.1.0')
assert.ok(contract.jsonSchemaDialect === undefined ||
  contract.jsonSchemaDialect === 'https://spec.openapis.org/oas/3.1/dialect/base')
for (const operation of ['add', 'subtract', 'multiply', 'divide']) {
  const post = contract.paths?.['/api/v1/operations/' + operation]?.post
  assert.equal(post?.operationId, operation)
  const request = post.requestBody.content['application/json'].schema
  assert.ok(request.required.includes('operands'))
  assert.equal(request.additionalProperties, false)
  const { minItems, maxItems, items } = request.properties.operands
  assert.equal(minItems, 2)
  assert.equal(maxItems, 100)
  assert.equal(items.type, 'number')
  const success = post.responses['200'].content['application/json'].schema
  for (const field of ['operation', 'operands', 'result']) assert.ok(success.required.includes(field))
}
console.log('OpenAPI 3.1 válido y cuatro operaciones verificadas.')
