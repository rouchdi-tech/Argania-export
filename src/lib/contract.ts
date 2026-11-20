import type { Scenario } from './dataset.ts'
import type { OrchestrationPayload, StepId } from './orchestration.ts'
import { STEP_IDS } from './orchestration.ts'

export const CONTRACT_VERSION = '1.0.0'
export const ORCHESTRATION_CONTRACT_VERSION = CONTRACT_VERSION
export const API_CONTRACT_VERSION = CONTRACT_VERSION

export type ContractValidationResult = {
  ok: boolean
  errors: string[]
}

export type HealthResponse = {
  ok: true
  app: string
  requestId?: string
}

export type ApiErrorResponse = {
  error: string
  requestId?: string
}

export type ChainStepResponse = {
  runId: string
  runAt: string
  scenario: 'nominal' | 'perturbe'
  operation: OrchestrationPayload['operation']
  executable: boolean
  etape_bloquante: StepId | null
  etape: OrchestrationPayload['etapes'][number] | undefined
  journal: OrchestrationPayload['journal']
  requestId?: string
}

export function isScenario(value: unknown): value is Scenario {
  return value === 'nominal' || value === 'perturbe'
}

export function isStepId(value: unknown): value is StepId {
  return typeof value === 'string' && (STEP_IDS as readonly string[]).includes(value)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

export function isOrchestrationPayload(value: unknown): value is OrchestrationPayload {
  if (!isRecord(value)) return false
  if (!isString(value.runId) || !isString(value.runAt) || !isScenario(value.scenario)) return false
  if (!isRecord(value.operation)) return false
  if (!isBoolean(value.executable)) return false
  if (value.etape_bloquante !== null && !isStepId(value.etape_bloquante)) return false
  if (!Array.isArray(value.etapes) || value.etapes.length !== STEP_IDS.length) return false
  if (!Array.isArray(value.anomalies) || !Array.isArray(value.alertes) || !Array.isArray(value.journal)) return false
  if (!isRecord(value.synthese)) return false
  return true
}

export function validateOrchestrationPayload(value: unknown): ContractValidationResult {
  if (isOrchestrationPayload(value)) return { ok: true, errors: [] }
  return { ok: false, errors: ['invalid orchestration payload'] }
}

export function parseOrchestrationPayload(value: unknown): OrchestrationPayload {
  if (!isOrchestrationPayload(value)) throw new Error('invalid orchestration payload')
  return value
}

export function isHealthResponse(value: unknown): value is HealthResponse {
  return isRecord(value) && value.ok === true && isString(value.app)
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return isRecord(value) && isString(value.error)
}

export function isChainStepResponse(value: unknown): value is ChainStepResponse {
  if (!isRecord(value)) return false
  return (
    isString(value.runId) &&
    isString(value.runAt) &&
    isScenario(value.scenario) &&
    isRecord(value.operation) &&
    isBoolean(value.executable) &&
    (value.etape_bloquante === null || isStepId(value.etape_bloquante)) &&
    Array.isArray(value.journal)
  )
}

export function createRequestId(): string {
  return crypto.randomUUID()
}

export const schemas = {
  orchestration: {
    $id: 'argania://contracts/orchestration',
    version: CONTRACT_VERSION,
    type: 'object',
    required: ['runId', 'runAt', 'scenario', 'operation', 'executable', 'etape_bloquante', 'etapes', 'synthese', 'anomalies', 'alertes', 'journal'],
  },
  health: {
    $id: 'argania://contracts/health',
    version: CONTRACT_VERSION,
    type: 'object',
    required: ['ok', 'app'],
  },
  apiError: {
    $id: 'argania://contracts/api-error',
    version: CONTRACT_VERSION,
    type: 'object',
    required: ['error'],
  },
  chainStep: {
    $id: 'argania://contracts/chain-step',
    version: CONTRACT_VERSION,
    type: 'object',
    required: ['runId', 'runAt', 'scenario', 'operation', 'executable', 'etape_bloquante', 'etape', 'journal'],
  },
}

export const contractSchemas = schemas