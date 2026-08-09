/** Public support contact — override via VITE_SUPPORT_EMAIL */
export const SUPPORT_EMAIL =
  import.meta.env.VITE_SUPPORT_EMAIL?.trim() || 'support@synccycle.app';

export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;
