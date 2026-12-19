import useLocale from './use-locale';

/** The name to show for someone else; a deleted account has no name left. */
const useDisplayName = () => {
  const { t } = useLocale();

  return (user: { name: string; deleted: boolean }) =>
    user.deleted ? t('DELETED_USER') : user.name;
};

export default useDisplayName;
