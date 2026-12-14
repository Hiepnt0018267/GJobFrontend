import api from './api'
import type {
  RecruiterTalentDetail,
  RecruiterTalentListResponse,
  RecruiterTalentSearchParams,
} from '../types/talent'

export const recruiterTalentService = {
  async listTalents(
    params: RecruiterTalentSearchParams = {},
    signal?: AbortSignal,
  ): Promise<RecruiterTalentListResponse> {
    const { data } = await api.get<RecruiterTalentListResponse>('/api/v1/recruiter/talents', {
      params,
      paramsSerializer: { indexes: null },
      signal,
    })
    return data
  },

  async getTalentDetail(
    candidateId: string,
    signal?: AbortSignal,
  ): Promise<RecruiterTalentDetail> {
    const { data } = await api.get<RecruiterTalentDetail>(
      `/api/v1/recruiter/talents/${candidateId}`,
      { signal },
    )
    return data
  },

  async fetchPublicCVFileBlob(candidateId: string, signal?: AbortSignal): Promise<Blob> {
    const { data } = await api.get<Blob>(`/api/v1/recruiter/talents/${candidateId}/cv-file`, {
      responseType: 'blob',
      signal,
    })
    return data
  },
}
