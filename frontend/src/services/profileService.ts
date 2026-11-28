import { apiClient } from '@/services/apiClient';
import type {
  PatientProfile,
  PatientProfileUpdatePayload,
} from '@/types/profile';
import { env } from '@/utils/env';

const PROFILE_PATH = `${env.apiV1Prefix}/profile`;

export async function fetchPatientProfile(): Promise<PatientProfile> {
  return apiClient.get<PatientProfile>(PROFILE_PATH);
}

export async function updatePatientProfile(
  payload: PatientProfileUpdatePayload,
): Promise<PatientProfile> {
  return apiClient.patch<PatientProfile>(PROFILE_PATH, payload);
}
