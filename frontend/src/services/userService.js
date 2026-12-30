import api from './api.js';

function mapProfileUser(user, { includePrivateFields = false } = {}) {
  if (
    !user ||
    typeof user !== 'object' ||
    typeof user.id !== 'string' ||
    typeof user.name !== 'string'
  ) {
    throw new Error('The server returned an invalid user profile.');
  }

  const profile = {
    id: user.id,
    name: user.name,
    location: typeof user.location === 'string' ? user.location : '',
    profileImage: typeof user.profileImage === 'string' ? user.profileImage : '',
    createdAt: typeof user.createdAt === 'string' ? user.createdAt : '',
  };
  if (includePrivateFields) {
    if (typeof user.email !== 'string') {
      throw new Error('The server returned an incomplete private profile.');
    }
    profile.email = user.email;
    profile.phone = typeof user.phone === 'string' ? user.phone : '';
  }
  return profile;
}

export async function getMyProfile() {
  const { data } = await api.get('/users/me');
  return mapProfileUser(data?.user, { includePrivateFields: true });
}

export async function updateMyProfile(details) {
  const { data } = await api.put('/users/me', details);
  if (typeof data?.message !== 'string') {
    throw new Error('The server returned an invalid profile update response.');
  }
  return {
    message: data.message,
    user: mapProfileUser(data.user, { includePrivateFields: true }),
  };
}

export async function getPublicProfile(userId) {
  const { data } = await api.get(
    `/users/${encodeURIComponent(userId)}`
  );
  return mapProfileUser(data?.user);
}
