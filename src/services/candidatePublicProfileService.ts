import api from './api'
import type {
  CandidatePublicProfile,
  CandidatePublicProfileUpdateRequest,
} from '../types/talent'

export const candidatePublicProfileService = {
  async getPublicProfile(signal?: AbortSignal): Promise<CandidatePublicProfile> {
    const { data } = await api.get<CandidatePublicProfile>('/api/v1/candidate/public-profile', {
      signal,
    })
    return data
  },

  async updatePublicProfile(
    payload: CandidatePublicProfileUpdateRequest,
  ): Promise<CandidatePublicProfile> {
    const { data } = await api.put<CandidatePublicProfile>(
      '/api/v1/candidate/public-profile',
      payload,
    )
    return data
  },
}
