import { createContext } from 'react'

// { user, setUser }: user is null when nobody is logged in.
export const AuthContext = createContext(null)
