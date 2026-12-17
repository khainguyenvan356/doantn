import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, ShoppingCart, Sparkles, X } from 'lucide-react';
import { formatPrice } from './data.js';
import { apiRequest } from './services/api.js';
import ProductImage from './ProductImage.jsx';

const greeting = () => ({
  id: `greeting-${Date.now()}`,
  role: 'assistant',
  text: 'Chào bạn! Mình có thể tư vấn dầu nhớt, bảo dưỡng và giúp bạn khoanh vùng sự cố kỹ thuật như xe khó nổ, rung khi tăng ga hoặc báo đèn lỗi.',
  quickReplies: ['Xe khó nổ nên kiểm tra gì?', 'Vì sao xe rung khi tăng ga?', 'Vision dùng nhớt gì?'],
});

export default function ChatAssistant({ onAdd, onDetail }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([greeting()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open, loading]);

  const sendMessage = async (raw) => {
    const content = raw.trim();
    if (!content || loading) return;
    const userMessage = { id: `user-${Date.now()}`, role: 'user', text: content };
    const history = [...messages, userMessage]
      .filter((message) => ['user', 'assistant'].includes(message.role) && message.text)
      .slice(-12)
      .map(({ role, text }) => ({ role, content: text }));

    setInput('');
    setLoading(true);
    setMessages((current) => [...current, userMessage]);
    try {
      const result = await apiRequest('/chat', { method: 'POST', body: { messages: history } }, null);
      setMessages((current) => [...current, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: result.reply || 'Mình chưa có câu trả lời phù hợp. Bạn thử hỏi lại nhé.',
        products: Array.isArray(result.suggestions) ? result.suggestions : [],
        quickReplies: ['Tư vấn xe khác'],
      }]);
    } catch (error) {
      setMessages((current) => [...current, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        text: error.message || 'Chưa thể kết nối trợ lý AI. Vui lòng thử lại sau.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([greeting()]);
    setInput('');
  };

  return <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end sm:bottom-6 sm:right-6">
    {open && <section className="mb-3 flex h-[min(620px,calc(100dvh-110px))] w-[min(380px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-gray-900/20" aria-label="Trợ lý dầu nhớt và kỹ thuật xe">
      <div className="flex items-center gap-3 bg-gray-950 px-4 py-4 text-white">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-600"><Bot size={21}/></span>
        <div className="min-w-0 flex-1"><b className="block text-sm">Trợ lý Lube Center</b><span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-gray-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/> DeepSeek · dầu nhớt và kỹ thuật xe</span></div>
        <button onClick={resetChat} className="rounded-lg p-2 text-gray-300 hover:bg-white/10 hover:text-white" aria-label="Bắt đầu tư vấn mới" title="Bắt đầu tư vấn mới"><Sparkles size={16}/></button>
        <button onClick={()=>setOpen(false)} className="rounded-lg p-2 text-gray-300 hover:bg-white/10 hover:text-white" aria-label="Đóng trợ lý"><X size={18}/></button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto bg-gray-50 p-4">
        {messages.map((message)=><div key={message.id} className={`flex ${message.role==='user'?'justify-end':'justify-start'}`}>
          <div className={`max-w-[88%] ${message.role==='user'?'rounded-2xl rounded-br-md bg-red-600 px-3.5 py-2.5 text-white':'rounded-2xl rounded-bl-md border border-gray-100 bg-white px-3.5 py-2.5 text-gray-700 shadow-sm'}`}>
            <p className="whitespace-pre-wrap text-xs leading-5">{message.text}</p>
            {message.products?.length > 0 && <section className="mt-3 space-y-2" aria-label="Sản phẩm gợi ý của Lube Center">
              <h3 className="text-xs font-bold text-gray-900">Sản phẩm gợi ý của shop</h3>
              {message.products.map(product => <article key={product.id} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                <button type="button" onClick={() => { onDetail?.(product); setOpen(false); }} className="flex w-full items-center gap-2 text-left hover:text-red-600">
                  <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-white">
                    <ProductImage product={product} className="h-11 w-11 object-contain" />
                  </span>
                  <span className="min-w-0 break-words text-xs font-bold">{product.name}<span className="mt-1 block text-[10px] font-medium text-red-700">Xem chi tiết</span></span>
                </button>
                {product.spec && <p className="mt-2 text-[10px] text-gray-600">{product.spec}</p>}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div><b className="text-xs text-gray-900">{formatPrice(product.discountPrice ?? product.price)}</b><p className="text-[10px] text-emerald-700">Còn {product.stockQuantity} sản phẩm</p></div>
                  <button type="button" onClick={() => onAdd?.({ ...product, id: Number(product.id), price: product.discountPrice ?? product.price })} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-red-700"><ShoppingCart size={12} /> Thêm giỏ</button>
                </div>
              </article>)}
            </section>}
            {message.quickReplies?.length>0 && <div className="mt-3 flex flex-wrap gap-1.5">{message.quickReplies.map((reply)=><button key={reply} onClick={reply === 'Tư vấn xe khác' ? resetChat : () => sendMessage(reply)} disabled={loading} className="rounded-full border border-red-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">{reply}</button>)}</div>}
          </div>
        </div>)}
        {loading && <div className="flex justify-start"><div className="rounded-2xl rounded-bl-md border border-gray-100 bg-white px-3.5 py-2.5 text-xs text-gray-500 shadow-sm">Đang tư vấn…</div></div>}
        <div ref={messagesEndRef}/>
      </div>
      <form onSubmit={event=>{event.preventDefault();sendMessage(input);}} className="flex items-center gap-2 border-t border-gray-100 bg-white p-3">
        <input value={input} onChange={event=>setInput(event.target.value)} placeholder="Hỏi về dầu nhớt hoặc sự cố của xe…" maxLength={1500} className="min-w-0 flex-1 rounded-xl bg-gray-100 px-3.5 py-3 text-xs outline-none focus:ring-2 focus:ring-red-100" aria-label="Tin nhắn cho trợ lý"/>
        <button disabled={!input.trim() || loading} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-600 text-white hover:bg-red-700 disabled:bg-gray-300" aria-label="Gửi tin nhắn"><Send size={16}/></button>
      </form>
    </section>}
    <button onClick={()=>setOpen(value=>!value)} className="relative grid h-16 w-16 place-items-center rounded-full bg-red-600 p-0 text-white shadow-lg shadow-red-300/60 transition hover:scale-105 hover:bg-red-700" aria-label={open?'Đóng trợ lý tư vấn':'Mở trợ lý dầu nhớt và kỹ thuật xe'} title="Dầu nhớt và kỹ thuật xe">
      {open ? <X size={26}/> : <MessageCircle size={27}/>} {!open&&<span className="absolute right-1 top-1 h-3 w-3 rounded-full border-2 border-red-600 bg-emerald-300"/>}
    </button>
  </div>;
}
