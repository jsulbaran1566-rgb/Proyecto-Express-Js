export interface AuthRecord { id:string; email:string; nombre:string; rol:string; activo:boolean; passwordHash:string|null; }
export interface UserRepository { findByEmail(email:string):Promise<AuthRecord|null>; }
