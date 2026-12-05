export interface Operator {
  id: string;
  username: string;
  roleId: string;
  roleCode: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  initialPlatformAdmin: boolean;
}
