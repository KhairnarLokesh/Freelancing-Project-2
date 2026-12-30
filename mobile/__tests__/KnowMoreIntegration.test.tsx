import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import '../src/i18n';
import i18n from '../src/i18n';
import { KnowMoreAssistantScreen } from '../src/screens/clinical/KnowMoreAssistantScreen';
import { closeDatabase, initDatabase } from '../src/db/database';
import { useAppStore } from '../src/store/useAppStore';
import { useClinicalStore } from '../src/store/useClinicalStore';
import { OFFLINE_FALLBACK_RESPONSES } from '../src/features/know-more/data/greetings';

describe('Know More Conversational AI Assistant — Integration Tests', () => {
  beforeEach(async () => {
    await closeDatabase();
    await initDatabase();
    jest.clearAllMocks();
    await i18n.changeLanguage('en');
    useAppStore.setState({
      language: 'en',
      isOffline: false,
      activeUser: {
        uid: 'student-test-1',
        identifier: 'ananya1042',
        role: 'student',
        status: 'active',
      },
    });
    useClinicalStore.setState({
      knowMoreMessages: [],
      knowMoreLoading: false,
      knowMoreHistoryLoaded: false,
    });
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('displays friendly welcome message, online status, and handles online health questions', async () => {
    const { getByTestId, getByText } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    expect(getByTestId('know-more-welcome-card')).toBeTruthy();
    expect(getByText(/I'm Sakhi AI, your friendly health companion/i)).toBeTruthy();
    expect(getByText('Online · Ready to chat')).toBeTruthy();

    await fireEvent.press(getByTestId('know-more-topic-0'));

    await waitFor(() => {
      expect(getByText(/uterus contracts to shed its lining/i)).toBeTruthy();
      expect(getByText(/Source: WHO Adolescent Health/i)).toBeTruthy();
    });
  });

  it('supports offline greetings and offline health FAQ retrieval without internet', async () => {
    useAppStore.setState({ isOffline: true });

    const { getByTestId, getByText } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    expect(getByText('Offline · Saved health guidance available')).toBeTruthy();
    expect(getByTestId('know-more-offline-banner')).toBeTruthy();

    const input = getByTestId('know-more-input');
    await fireEvent.changeText(input, 'Good morning');
    await fireEvent.press(getByTestId('know-more-send-btn'));

    await waitFor(() => {
      expect(getByText(/Good morning! 🌸 How can I help you today\?/i)).toBeTruthy();
    });

    await fireEvent.changeText(input, 'What foods are rich in iron?');
    await fireEvent.press(getByTestId('know-more-send-btn'));

    await waitFor(() => {
      expect(getByText(/spinach, methi, rajma/i)).toBeTruthy();
    });

    await fireEvent.changeText(input, 'Tell me about astronomy');
    await fireEvent.press(getByTestId('know-more-send-btn'));

    await waitFor(() => {
      expect(getByText(OFFLINE_FALLBACK_RESPONSES.en)).toBeTruthy();
    });
  });

  it('updates connection status on disconnect/reconnect without interrupting existing conversation', async () => {
    const { getByTestId, getByText, queryByTestId } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    const input = getByTestId('know-more-input');
    await fireEvent.changeText(input, 'Hello');
    await fireEvent.press(getByTestId('know-more-send-btn'));

    await waitFor(() => {
      expect(getByText(/Welcome to Sakhi Care/i)).toBeTruthy();
    });

    // Simulate internet disconnect
    await act(async () => {
      useAppStore.getState().setIsOffline(true);
    });

    expect(getByText('Offline · Saved health guidance available')).toBeTruthy();
    expect(getByText(/Welcome to Sakhi Care/i)).toBeTruthy();

    // Simulate internet reconnect
    await act(async () => {
      useAppStore.getState().setIsOffline(false);
    });

    expect(getByText('Online · Ready to chat')).toBeTruthy();
    expect(queryByTestId('know-more-offline-banner')).toBeNull();
    expect(getByText(/Welcome to Sakhi Care/i)).toBeTruthy();
  });

  it('persists chat history in SQLite and restores it across store resets', async () => {
    await useClinicalStore.getState().sendKnowMoreMessage('Hi!', true);
    await useClinicalStore
      .getState()
      .sendKnowMoreMessage('What are the signs of anemia?', true);

    expect(useClinicalStore.getState().knowMoreMessages.length).toBe(4);

    // Clear in-memory Zustand state to simulate app restart
    useClinicalStore.setState({
      knowMoreMessages: [],
      knowMoreHistoryLoaded: false,
    });

    const { getAllByText, getByText } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    await waitFor(() => {
      // Appears both in the restored chat bubble and in SuggestedQuestions chips
      expect(
        getAllByText('What are the signs of anemia?').length,
      ).toBeGreaterThanOrEqual(2);
      expect(getByText(/pale inner lower eyelids/i)).toBeTruthy();
    });
  });

  it('renders localized strings and responses when switching to Hindi or Marathi', async () => {
    await i18n.changeLanguage('hi');
    useAppStore.setState({ language: 'hi', isOffline: true });

    const { getByText, getByTestId } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    expect(
      getByText('ऑफ़लाइन · सहेजी गई स्वास्थ्य मार्गदर्शिका उपलब्ध'),
    ).toBeTruthy();
    expect(getByText(/मैं Sakhi AI हूँ/i)).toBeTruthy();

    const input = getByTestId('know-more-input');
    await fireEvent.changeText(input, 'धन्यवाद');
    await fireEvent.press(getByTestId('know-more-send-btn'));

    await waitFor(() => {
      expect(getByText(/आपका बहुत-बहुत स्वागत है/i)).toBeTruthy();
    });
  });

  it('scrolls to the newly selected predefined user message near the top without calling scrollToEnd', async () => {
    const { ScrollView } = require('react-native');
    const scrollToSpy = jest.spyOn(ScrollView.prototype, 'scrollTo');
    const scrollToEndSpy = jest.spyOn(ScrollView.prototype, 'scrollToEnd');

    const { getByTestId, getByText } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    await fireEvent.press(getByTestId('know-more-topic-0'));

    await waitFor(() => {
      expect(getByText(/uterus contracts to shed its lining/i)).toBeTruthy();
    });

    const userMsg = useClinicalStore
      .getState()
      .knowMoreMessages.find((m) => m.sender === 'user');
    expect(userMsg).toBeTruthy();

    await act(async () => {
      fireEvent(getByTestId(`know-more-msg-${userMsg!.id}`), 'layout', {
        nativeEvent: { layout: { y: 180, height: 48 } },
      });
    });

    expect(scrollToEndSpy).not.toHaveBeenCalled();
    expect(scrollToSpy).toHaveBeenCalledWith({
      y: 168,
      animated: true,
    });

    scrollToSpy.mockRestore();
    scrollToEndSpy.mockRestore();
  });

  it('shows floating scroll-to-bottom button when scrolled away from bottom and hides after press', async () => {
    const { ScrollView } = require('react-native');
    const scrollToEndSpy = jest.spyOn(ScrollView.prototype, 'scrollToEnd');

    const { queryByTestId, getByTestId } = await render(
      <NavigationContainer>
        <KnowMoreAssistantScreen />
      </NavigationContainer>,
    );

    expect(queryByTestId('know-more-scroll-bottom-btn')).toBeNull();

    const scrollView = getByTestId('know-more-scroll-view');
    await act(async () => {
      fireEvent.scroll(scrollView, {
        nativeEvent: {
          contentOffset: { y: 100 },
          contentSize: { height: 1000 },
          layoutMeasurement: { height: 500 },
        },
      });
    });

    const btn = getByTestId('know-more-scroll-bottom-btn');
    expect(btn).toBeTruthy();

    await fireEvent.press(btn);
    expect(scrollToEndSpy).toHaveBeenCalledWith({ animated: true });

    // Intermediate scroll frame while animation is still in progress: button stays stable
    await act(async () => {
      fireEvent.scroll(scrollView, {
        nativeEvent: {
          contentOffset: { y: 250 },
          contentSize: { height: 1000 },
          layoutMeasurement: { height: 500 },
        },
      });
    });
    expect(queryByTestId('know-more-scroll-bottom-btn')).toBeTruthy();

    // Scroll settles at the bottom (within 24px tolerance): button hides cleanly
    await act(async () => {
      fireEvent.scroll(scrollView, {
        nativeEvent: {
          contentOffset: { y: 490 },
          contentSize: { height: 1000 },
          layoutMeasurement: { height: 500 },
        },
      });
    });
    expect(queryByTestId('know-more-scroll-bottom-btn')).toBeNull();

    scrollToEndSpy.mockRestore();
  });
});
