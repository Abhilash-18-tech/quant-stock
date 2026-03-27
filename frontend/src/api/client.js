import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({ baseURL: BASE, timeout: 30000 })

export const fetchSamplePortfolio = () =>
  api.get('/data/sample-portfolio').then(r => r.data)

export const fetchVaR = (payload) =>
  api.post('/risk/var', payload).then(r => r.data)

export const fetchStressTest = (payload) =>
  api.post('/risk/stress-test', payload).then(r => r.data)

export const fetchRebalance = (payload) =>
  api.post('/optimize/rebalance', payload).then(r => r.data)

export const fetchHealth = () =>
  api.get('/health').then(r => r.data)
