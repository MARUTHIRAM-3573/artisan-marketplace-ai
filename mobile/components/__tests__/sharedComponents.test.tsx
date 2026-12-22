import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { LoadingState } from '../feedback/LoadingState';
import { ErrorState } from '../feedback/ErrorState';
import { EmptyState } from '../feedback/EmptyState';

describe('Shared UI Components', () => {
  afterEach(() => {
    cleanup();
  });

  describe('Button', () => {
    it('renders with title and fires onPress callback', async () => {
      const onPressMock = jest.fn();
      await render(<Button title="Submit Order" onPress={onPressMock} />);

      const button = screen.getByRole('button', { name: 'Submit Order' });
      expect(button).toBeTruthy();

      await fireEvent.press(button);
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('renders outline and ghost variants properly', async () => {
      await render(
        <>
          <Button title="Outline Action" variant="outline" />
          <Button title="Ghost Action" variant="ghost" />
        </>
      );

      expect(screen.getByText('Outline Action')).toBeTruthy();
      expect(screen.getByText('Ghost Action')).toBeTruthy();
    });
  });

  describe('Badge', () => {
    it('renders text label correctly', async () => {
      await render(<Badge label="Handmade Pottery" />);
      expect(screen.getByText('Handmade Pottery')).toBeTruthy();
    });
  });

  describe('Card', () => {
    it('renders child content correctly', async () => {
      await render(
        <Card>
          <Text>Card Content Body</Text>
        </Card>
      );
      expect(screen.getByText('Card Content Body')).toBeTruthy();
    });
  });

  describe('LoadingState', () => {
    it('renders progress indicator and custom loading message', async () => {
      await render(<LoadingState message="Processing artisan photo…" />);

      const messageEl = screen.getByText('Processing artisan photo…');
      expect(messageEl).toBeTruthy();
      expect(messageEl.parent?.props.accessibilityRole).toBe('progressbar');
    });
  });

  describe('ErrorState', () => {
    it('renders alert container, message, and retry button', async () => {
      const onRetryMock = jest.fn();
      await render(
        <ErrorState message="Connection timed out." onRetry={onRetryMock} />
      );

      const titleEl = screen.getByText('Something went wrong');
      expect(titleEl).toBeTruthy();
      expect(titleEl.parent?.props.accessibilityRole).toBe('alert');
      expect(screen.getByText('Connection timed out.')).toBeTruthy();

      const retryBtn = screen.getByText('Try again');
      await fireEvent.press(retryBtn);
      expect(onRetryMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('EmptyState', () => {
    it('renders title, message, and optional action button', async () => {
      const onActionMock = jest.fn();
      await render(
        <EmptyState
          title="No Items"
          message="Your cart is currently empty."
          actionLabel="Explore Crafts"
          onAction={onActionMock}
        />
      );

      expect(screen.getByText('No Items')).toBeTruthy();
      expect(screen.getByText('Your cart is currently empty.')).toBeTruthy();

      const actionBtn = screen.getByRole('button', { name: 'Explore Crafts' });
      await fireEvent.press(actionBtn);
      expect(onActionMock).toHaveBeenCalledTimes(1);
    });
  });
});
