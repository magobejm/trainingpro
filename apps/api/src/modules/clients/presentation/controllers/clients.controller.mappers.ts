import { resolveStoredFileUrl, type StoredFileUrls } from '../../../files/domain/resolve-stored-file-url';
import type { Client } from '../../domain/client';
import type { ClientManagementSection } from '../../domain/client-management-section';
import type { ClientMeasurement } from '../../domain/client-measurement';
import type { ClientProgressPhoto } from '../../domain/client-progress-photo';
import type { CreateClientDto } from '../dto/create-client.dto';
import type { UpdateClientDto } from '../dto/update-client.dto';

export function mapUpdateDto(body: UpdateClientDto) {
  return {
    ...body,
    birthDate: body.birthDate === undefined ? undefined : body.birthDate ? new Date(body.birthDate) : null,
  };
}

export function mapCreateDto(body: CreateClientDto) {
  return {
    ...body,
    birthDate: body.birthDate ? new Date(body.birthDate) : null,
  };
}

export function mapClientOutput(client: Client, urls?: StoredFileUrls) {
  return { ...mapClientCoreOutput(client, urls), ...mapClientProfileOutput(client, urls) };
}

export function mapManagementSection(item: ClientManagementSection) {
  return {
    archived: item.archived,
    code: item.code,
    sortOrder: item.sortOrder,
  };
}

export function mapProgressPhotoOutput(photo: ClientProgressPhoto, urls?: StoredFileUrls) {
  const imageValue = photo.imageUrl;
  const resolvedImageUrl = resolveStoredFileUrl(imageValue, urls, {
    allowedPrivatePrefixes: [`clients/progress/${photo.clientId}/`],
  });
  return {
    archived: photo.archived,
    clientId: photo.clientId,
    createdAt: formatIso(photo.createdAt),
    id: photo.id,
    imagePath: imageValue,
    imageUrl: resolvedImageUrl,
    pose: photo.pose,
    updatedAt: formatIso(photo.updatedAt),
    uploadedBy: photo.uploadedBy,
  };
}

export function mapMeasurementOutput(item: ClientMeasurement) {
  return {
    bodyFatPct: item.bodyFatPct,
    clientId: item.clientId,
    createdAt: formatIso(item.createdAt),
    fcMax: item.fcMax,
    fcRest: item.fcRest,
    heightCm: item.heightCm,
    hipCm: item.hipCm,
    id: item.id,
    measuredAt: formatIso(item.measuredAt),
    notes: item.notes,
    recordedBy: item.recordedBy,
    skinfoldsJson: item.skinfoldsJson,
    waistCm: item.waistCm,
    weightKg: item.weightKg,
  };
}

function mapClientCoreOutput(client: Client, urls?: StoredFileUrls) {
  const resolvedAvatarUrl = client.avatarUrl
    ? resolveStoredFileUrl(client.avatarUrl, urls, {
        allowedPrivatePrefixes: [`clients/avatars/${client.id}/`],
      })
    : '';
  return {
    avatarUrl: resolvedAvatarUrl || resolveDefaultAvatarUrl(client.id),
    birthDate: formatDate(client.birthDate),
    coachMembershipId: client.coachMembershipId,
    createdAt: formatIso(client.createdAt),
    email: client.email,
    firstName: client.firstName,
    heightCm: client.heightCm,
    id: client.id,
    lastName: client.lastName,
    lastActivityAt: client.lastActivityAt ? formatIso(client.lastActivityAt) : null,
    notes: client.notes,
    objective: client.objective,
    objectiveId: client.objectiveId,
    organizationId: client.organizationId,
    phone: client.phone,
    sex: client.sex,
    updatedAt: formatIso(client.updatedAt),
    weightKg: client.weightKg,
    trainingPlanId: client.trainingPlanId,
    trainingPlan: client.trainingPlan,
    ...(client.status ? { status: client.status } : {}),
  };
}

function mapClientProfileOutput(client: Client, urls?: StoredFileUrls) {
  return {
    allergies: client.allergies,
    considerations: client.considerations,
    fcMax: client.fcMax,
    fcRest: client.fcRest,
    fitnessLevel: client.fitnessLevel,
    hipCm: client.hipCm,
    injuries: client.injuries,
    progressPhotos: client.progressPhotos.map((photo) => mapProgressPhotoOutput(photo, urls)),
    secondaryObjectives: client.secondaryObjectives,
    waistCm: client.waistCm,
  };
}

function formatDate(date: Date | null): string | null {
  if (!date) return null;
  if (!(date instanceof Date) || isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function formatIso(date: Date | string): string {
  return (date instanceof Date ? date : new Date(date)).toISOString();
}

function resolveDefaultAvatarUrl(clientId: string): string {
  void clientId;
  return `${resolvePublicAssetBaseUrl()}/assets/avatars/pixar-robot-neutral.svg`;
}

function resolvePublicAssetBaseUrl(): string {
  return process.env.PUBLIC_ASSET_BASE_URL ?? `http://localhost:${process.env.PORT ?? 8080}`;
}
