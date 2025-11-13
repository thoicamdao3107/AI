import { insforge } from './insforge';

export async function getCurrentUser() {
  const { data: userData, error } = await insforge.auth.getCurrentUser();
  if (error) {
    console.error('Error fetching user data:', error);
    return { user: null, profile: null };
  }
  return { user: userData.user, profile: userData.profile };
}

export async function signUp(email: string, password: string) {
  const { data, error } = await insforge.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await insforge.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await insforge.auth.signOut();
  if (error) throw error;
}
