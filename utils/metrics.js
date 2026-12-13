import { Registry, Histogram, Counter, collectDefaultMetrics } from 'prom-client'

/**
 * Métricas do Node, no formato que o Prometheus lê (GET /metrics).
 * O processo só EXPÕE os números; quem busca (pull) e guarda é o Prometheus, quem desenha é o Grafana.
 */
export const register = new Registry()

// Métricas do próprio processo Node: memória, CPU, event loop
collectDefaultMetrics({ register })

// Duração de cada requisição HTTP: o histograma guarda a contagem por faixa de tempo (buckets),
// e é daí que o Grafana calcula as requisições por segundo, a taxa de erro e o p95
export const httpDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [register]
})

// Listagens atendidas pelo Redis (X-Cache: HIT), por listagem
export const cacheHits = new Counter({
    name: 'cache_hits_total',
    help: 'Listagens atendidas pelo Redis (X-Cache: HIT)',
    labelNames: ['listing'],
    registers: [register]
})

// Listagens lidas do Postgres porque não estavam no Redis (X-Cache: MISS), por listagem
export const cacheMisses = new Counter({
    name: 'cache_misses_total',
    help: 'Listagens lidas do Postgres por falta no Redis (X-Cache: MISS)',
    labelNames: ['listing'],
    registers: [register]
})

// Jobs entregues ao RabbitMQ, por Job. O rótulo é job_name porque "job" já é o rótulo que o Prometheus dá a cada alvo
export const jobsDispatched = new Counter({
    name: 'jobs_dispatched_total',
    help: 'Jobs entregues ao RabbitMQ, por Job',
    labelNames: ['job_name'],
    registers: [register]
})
