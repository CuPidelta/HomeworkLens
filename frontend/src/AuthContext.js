import { createContext } from 'react'

// { user, setUser }: user is null when nobody is logged in.
// { newEmail, setNewEmail }: the account just made, until its first login.
export const AuthContext = createContext(null)
