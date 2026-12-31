import { AdoptionRequestResponse, AdoptionRequestStatus, DenialReason } from '@animavita/types';
import { screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import React from 'react';

import { AdoptionRequestDetail } from './adoption-request-detail';

import { server } from '@/test/msw/server';
import { renderWithProviders } from '@/test/test-utils';

const mockGoBack = jest.fn();
const mockNavigate = jest.fn();

jest.mock('@/navigation/use-navigation', () => ({
  useNavigation: () => ({
    goBack: mockGoBack,
    navigate: mockNavigate,
  }),
}));

const mockPendingRequest: AdoptionRequestResponse = {
  id: '1',
  status: AdoptionRequestStatus.PENDING,
  petId: 'pet1',
  adopterId: 'adopter1',
  denialReason: null,
  contactShared: false,
  pet: {
    id: 'pet1',
    name: 'Rex',
    breed: 'Labrador',
    type: 'dog',
    owner: {
      id: 'owner1',
      name: 'Maria Silva',
      deleted: false,
    },
  },
  adopter: {
    id: 'adopter1',
    name: 'John Doe',
    deleted: false,
  },
  createdAt: '2025-01-15T10:30:00.000Z',
  updatedAt: '2025-01-15T10:30:00.000Z',
};

const mockAcceptedRequest: AdoptionRequestResponse = {
  ...mockPendingRequest,
  id: '2',
  status: AdoptionRequestStatus.ACCEPTED,
  updatedAt: '2025-01-15T14:30:00.000Z',
};

const mockDeniedRequest: AdoptionRequestResponse = {
  ...mockPendingRequest,
  id: '3',
  status: AdoptionRequestStatus.DENIED,
  denialReason: DenialReason.REJECTED_BY_OWNER,
  updatedAt: '2025-01-15T16:30:00.000Z',
};

describe('AdoptionRequestDetail (Owner)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('pending request', () => {
    const route = {
      params: {
        request: mockPendingRequest,
      },
    };

    it('displays pet name', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Rex')).toBeVisible();
    });

    it('displays pet breed', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Labrador')).toBeVisible();
    });

    it('displays pet type', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Cão')).toBeVisible();
    });

    it('displays pending status badge', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Aguardando sua resposta')).toBeVisible();
    });

    it('displays formatted request date', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText(/15 de janeiro de 2025/)).toBeVisible();
    });

    it('displays adopter name', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('John Doe')).toBeVisible();
    });

    it('displays adopter info section title', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Informações do Adotante')).toBeVisible();
    });

    it('displays contact info notice', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(
        screen.getByText(
          'As informações de contato serão compartilhadas após a aprovação da solicitação.'
        )
      ).toBeVisible();
    });

    it('displays accept button', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Aprovar Adoção')).toBeVisible();
    });

    it('displays deny button', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Recusar Solicitação')).toBeVisible();
    });

    it('calls handleAcceptRequest when accept button is pressed', async () => {
      const { user } = renderWithProviders(<AdoptionRequestDetail route={route} />);

      const acceptButton = screen.getByText('Aprovar Adoção');
      await user.press(acceptButton);

      expect(mockGoBack).toHaveBeenCalled();
    });

    it('denies the request and goes back when the deny button is pressed', async () => {
      const denied: string[] = [];
      server.use(
        http.patch('*/api/v1/adoption-requests/:id/deny', ({ params }) => {
          denied.push(params.id as string);
          return new HttpResponse(null, { status: 200 });
        })
      );

      const { user } = renderWithProviders(<AdoptionRequestDetail route={route} />);

      await user.press(screen.getByText('Recusar Solicitação'));

      await waitFor(() => expect(denied).toEqual(['1']));
      await waitFor(() => expect(mockGoBack).toHaveBeenCalled());
    });

    it('stays on the screen when the request has already been resolved', async () => {
      let attempts = 0;
      server.use(
        http.patch('*/api/v1/adoption-requests/:id/deny', () => {
          attempts += 1;
          return HttpResponse.json({ message: 'conflict' }, { status: 409 });
        })
      );

      const { user } = renderWithProviders(<AdoptionRequestDetail route={route} />);

      await user.press(screen.getByText('Recusar Solicitação'));

      await waitFor(() => expect(attempts).toBe(1));
      expect(mockGoBack).not.toHaveBeenCalled();
      expect(screen.getByText('Recusar Solicitação')).toBeVisible();
    });

    it('does not show already handled message', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.queryByText('Esta solicitação já foi aprovada')).not.toBeOnTheScreen();
      expect(screen.queryByText('Esta solicitação já foi recusada')).not.toBeOnTheScreen();
    });
  });

  describe('accepted request', () => {
    const route = {
      params: {
        request: mockAcceptedRequest,
      },
    };

    it('displays accepted status badge', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Aprovada')).toBeVisible();
    });

    it('displays already accepted message', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Esta solicitação já foi aprovada')).toBeVisible();
    });

    it('does not display accept button', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.queryByText('Aprovar Adoção')).not.toBeOnTheScreen();
    });

    it('does not display deny button', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.queryByText('Recusar Solicitação')).not.toBeOnTheScreen();
    });
  });

  describe('cancelled request', () => {
    const route = {
      params: {
        request: { ...mockPendingRequest, status: AdoptionRequestStatus.CANCELLED },
      },
    };

    it('says the adopter withdrew, not that the owner declined', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Cancelada pelo adotante')).toBeVisible();
      expect(screen.getByText('O adotante cancelou esta solicitação')).toBeVisible();
      expect(screen.queryByText('Recusada')).not.toBeOnTheScreen();
      expect(screen.queryByText('Esta solicitação já foi recusada')).not.toBeOnTheScreen();
    });

    it('offers no actions', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.queryByText('Recusar Solicitação')).not.toBeOnTheScreen();
      expect(screen.queryByText('Aprovar Adoção')).not.toBeOnTheScreen();
    });
  });

  describe('denied request', () => {
    const route = {
      params: {
        request: mockDeniedRequest,
      },
    };

    it('displays denied status badge', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Recusada')).toBeVisible();
    });

    it('displays already denied message', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Esta solicitação já foi recusada')).toBeVisible();
    });

    it('does not display accept button', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.queryByText('Aprovar Adoção')).not.toBeOnTheScreen();
    });

    it('does not display deny button', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.queryByText('Recusar Solicitação')).not.toBeOnTheScreen();
    });
  });

  describe('cat adoption request', () => {
    const catRequest: AdoptionRequestResponse = {
      ...mockPendingRequest,
      pet: {
        ...mockPendingRequest.pet,
        name: 'Mittens',
        breed: 'Persian',
        type: 'cat',
      },
    };

    const route = {
      params: {
        request: catRequest,
      },
    };

    it('displays cat type correctly', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Gato')).toBeVisible();
    });

    it('displays cat name', () => {
      renderWithProviders(<AdoptionRequestDetail route={route} />);

      expect(screen.getByText('Mittens')).toBeVisible();
    });
  });

  describe('when the adopter deleted their account', () => {
    it('shows "Usuário excluído" instead of a blank name', () => {
      const deletedAdopterRoute = {
        params: {
          request: {
            ...mockPendingRequest,
            adopter: { ...mockPendingRequest.adopter, name: '', deleted: true },
          },
        },
      };

      renderWithProviders(<AdoptionRequestDetail route={deletedAdopterRoute} />);

      expect(screen.getByText('Usuário excluído')).toBeVisible();
      expect(screen.queryByText('John Doe')).not.toBeOnTheScreen();
    });
  });

  describe('reporting the adopter', () => {
    const route = { params: { request: mockPendingRequest } };

    it('sends a report about the adopter with the chosen reason and comment', async () => {
      let body: unknown;
      server.use(
        http.post('*/api/v1/reports', async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ id: 'report1' }, { status: 201 });
        })
      );
      const { user } = renderWithProviders(<AdoptionRequestDetail route={route} />);

      await user.press(screen.getByLabelText('Mais ações'));
      await user.press(await screen.findByText('Denunciar'));
      await user.press(await screen.findByText('Comportamento ofensivo'));
      await user.type(screen.getByLabelText('Comentário (opcional)'), 'Me xingou');
      await user.press(screen.getByText('Enviar denúncia'));

      await waitFor(() =>
        expect(body).toEqual({
          target: { type: 'user', id: 'adopter1' },
          reason: 'offensive_behaviour',
          comment: 'Me xingou',
        })
      );
    });

    it('is not offered once the adopter deleted their account', () => {
      const request: AdoptionRequestResponse = {
        ...mockPendingRequest,
        contactShared: false,
        adopter: { ...mockPendingRequest.adopter, deleted: true },
      };

      renderWithProviders(<AdoptionRequestDetail route={{ params: { request } }} />);

      expect(screen.queryByLabelText('Mais ações')).not.toBeOnTheScreen();
    });
  });
});
