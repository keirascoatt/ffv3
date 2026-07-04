import type { ApiClient } from "../client";
import type {
  User,
  Profile,
  UpdateProfileRequest,
  ChangePasswordRequest,
} from "../../types/user";

export const getUser = (api: ApiClient) =>
  api.get<{ success: boolean; data: User }>("/user");

export const getProfile = (api: ApiClient) =>
  api.get<{ success: boolean; data: Profile }>("/profile");

export const updateProfile = (api: ApiClient, body: UpdateProfileRequest) =>
  api.post<{ success: boolean; data: Profile; message: string }>("/profile", body);

export const changePassword = (api: ApiClient, body: ChangePasswordRequest) =>
  api.post<{ success: boolean; message: string }>(
    "/profile/change-password",
    body,
  );
