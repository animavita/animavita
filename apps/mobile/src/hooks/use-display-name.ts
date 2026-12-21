import useLocale from './use-locale';

const useDisplayName = () => {
  const { t } = useLocale();

  return (user: { name: string; deleted: boolean }) =>
    user.deleted ? t('DELETED_USER') : user.name;
};

export default useDisplayName;
