const { app } = require('@azure/functions');

app.http('hello', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'hello',
  handler: async (request) => {
    const nombre = request.query.get('name') || 'mundo';
    return { jsonBody: { message: `Hola ${nombre} desde una función` } };
  },
});
