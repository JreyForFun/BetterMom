import React from 'react';
import { render, act, fireEvent } from '@testing-library/react-native';
import AnimatedSplash from '../src/components/AnimatedSplash';

// Mock Animated
jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');

describe('AnimatedSplash', () => {
  it('renders correctly', () => {
    const onFinish = jest.fn();
    const { getByTestId } = render(<AnimatedSplash onFinish={onFinish} />);

    expect(getByTestId('splash-screen')).toBeTruthy();
    expect(getByTestId('app-title').props.children).toBe('Better Mom');
  });

  it('calls onFinish after animation', () => {
    jest.useFakeTimers();
    const onFinish = jest.fn();

    render(<AnimatedSplash onFinish={onFinish} />);

    // Fast-forward time
    act(() => {
      jest.advanceTimersByTime(5000); // Should trigger the timeout
    });

    expect(onFinish).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it('shows placeholder when image fails to load', () => {
    const onFinish = jest.fn();
    const { getByTestId, queryByTestId } = render(
      <AnimatedSplash onFinish={onFinish} />
    );

    // Simulate image error
    fireEvent(getByTestId('splash-logo'), 'error');

    expect(queryByTestId('logo-placeholder')).toBeTruthy();
  });
});
