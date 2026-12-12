// Todo id público é UUID v4, gerado pelo Postgres (gen_random_uuid()); nenhum id é sequencial.
// Um id fora desse formato é recusado com 400 antes de chegar ao banco.
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export const isUuid = (value) => typeof value === 'string' && UUID_V4.test(value)
