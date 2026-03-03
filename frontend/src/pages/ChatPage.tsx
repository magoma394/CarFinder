import ChatBot from '../components/ChatBot';
import BackToHome from '../components/BackToHome';

const ChatPage = () => {
  return (
    <>
      <BackToHome />
      <ChatBot fullPage={true} />
    </>
  );
};

export default ChatPage;