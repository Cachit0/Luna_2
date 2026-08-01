//Constants shared between `src/frontend` and `src/backend`

export const LAUNCH_STATUSES = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED'];
export const ASSET_TYPES = ['IMAGE', 'VIDEO', 'DOC', 'LINK'];
export const USER_ROLES = ['CREATOR', 'APPROVER'];

//Presentation labels, shared so the UI and the API never drift apart.
export const STATUS_LABELS = {
  DRAFT: 'Draft',
  IN_REVIEW: 'In review',
  APPROVED: 'Approved',
  PUBLISHED: 'Published',
};

export const ROLE_LABELS = {
  CREATOR: 'Creator',
  APPROVER: 'Approver',
};

export const ASSET_TYPE_LABELS = {
  IMAGE: 'Image',
  VIDEO: 'Video',
  DOC: 'Document',
  LINK: 'Link',
};

export const todayISO = () => new Date().toISOString().slice(0, 10);
