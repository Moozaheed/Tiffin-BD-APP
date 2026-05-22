export enum Role {
  SUPERADMIN = 'SUPERADMIN',
  BRANCH_MANAGER = 'BRANCH_MANAGER',
  BRANCH_STAFF = 'BRANCH_STAFF',
}

export interface User {
  id: string;
  username: string;
  role: Role;
  branchId: string;
}
