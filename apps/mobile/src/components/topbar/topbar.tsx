import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Box, Icon, Pressable } from 'native-base';
import { ReactNode } from 'react';

type TopbarProps = {
  right?: ReactNode;
};

const Topbar = ({ right }: TopbarProps) => {
  const { goBack } = useNavigation();

  return (
    <Box display="flex" flexDirection="row" justifyContent="space-between" alignItems="center">
      <Pressable onPress={() => goBack()}>
        <Icon as={Ionicons} name="chevron-back-outline" size="lg" ml={-2} />
      </Pressable>
      {right}
    </Box>
  );
};

export default Topbar;
