import { Ionicons } from '@expo/vector-icons';
import { Button, Center, Icon, Text } from 'native-base';
import React, { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];

export type StatusStateProps = {
  icon: IconName;
  iconColor: string;
  title: string;
  description: string;
  action?: {
    label: string;
    icon: IconName;
    onPress: () => void;
  };
};

export const StatusState = ({ icon, iconColor, title, description, action }: StatusStateProps) => (
  <Center flex="1" paddingX="6">
    <Icon as={Ionicons} name={icon} size="64px" color={iconColor} mb="4" />
    <Text fontSize="xl" fontWeight="bold" color="gray.600" textAlign="center" mb="2">
      {title}
    </Text>
    <Text fontSize="md" color="gray.500" textAlign="center" mb={action ? '4' : undefined}>
      {description}
    </Text>
    {action && (
      <Button
        variant="solid"
        colorScheme="primary"
        leftIcon={<Icon as={Ionicons} name={action.icon} />}
        onPress={action.onPress}
      >
        {action.label}
      </Button>
    )}
  </Center>
);
