import { Ionicons } from '@expo/vector-icons';
import { Actionsheet, Icon, IIconProps, Pressable, useDisclose } from 'native-base';
import React from 'react';

import useLocale from '@/hooks/use-locale';

export type ActionsMenuItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
};

type ActionsMenuProps = {
  items: ActionsMenuItem[];
  iconColor?: IIconProps['color'];
};

export const ActionsMenu = ({ items, iconColor = 'coolGray.700' }: ActionsMenuProps) => {
  const { t } = useLocale();
  const { isOpen, onOpen, onClose } = useDisclose();

  const choose = (item: ActionsMenuItem) => {
    onClose();
    item.onPress();
  };

  return (
    <>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t('ACTIONS_MENU.OPEN')}
        hitSlop={8}
      >
        <Icon as={Ionicons} name="ellipsis-horizontal" size="lg" color={iconColor} />
      </Pressable>

      <Actionsheet isOpen={isOpen} onClose={onClose}>
        <Actionsheet.Content>
          {items.map((item) => (
            <Actionsheet.Item
              key={item.label}
              startIcon={<Icon as={Ionicons} name={item.icon} size="sm" />}
              onPress={() => choose(item)}
            >
              {item.label}
            </Actionsheet.Item>
          ))}
        </Actionsheet.Content>
      </Actionsheet>
    </>
  );
};
