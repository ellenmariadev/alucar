export interface UserPublicData {
  id: string;
  name: string;
  email: string;
}

export interface AuthenticatedUser extends UserPublicData {
  createdAt: Date;
}
