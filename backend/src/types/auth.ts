export interface UserPublicData {
  id: string;
  name: string;
  email: string;
}

export interface AuthenticatedUser extends UserPublicData {
  createdAt: Date;
}

export interface LoginResult {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: UserPublicData;
}
