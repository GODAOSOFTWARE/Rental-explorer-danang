import { useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import type { TicketKind } from '@/src/entities/operations/model/types';
import { useI18n } from '@/src/shared/lib/i18n';

interface SupportChatDrawerProps {
  open: boolean;
  defaultApartmentCode?: string;
  onClose: () => void;
}

export function SupportChatDrawer({ open, defaultApartmentCode, onClose }: SupportChatDrawerProps) {
  const { chatMessages, sendChatMessage, createTicket } = useResidenceStore();
  const { lang } = useI18n();
  const [tab, setTab] = useState<'chat' | 'ticket'>('chat');

  const defaultAuthor = lang === 'vi' ? 'Khách thuê' : lang === 'en' ? 'Guest' : 'Гость';
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [text, setText] = useState('');

  const [ticketKind, setTicketKind] = useState<TicketKind>('suggestion');
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketCode, setTicketCode] = useState(defaultApartmentCode ?? '202');
  const [ticketSent, setTicketSent] = useState(false);

  if (!open) return null;

  const copy =
    lang === 'vi'
      ? {
          title: 'Liên hệ chủ nhà · Zalo',
          subtitle: '178 Lê Am · tư vấn trực tiếp không qua môi giới',
          tabChat: 'Chat trực tiếp',
          tabTicket: 'Góp ý / Báo sự cố',
          namePh: 'Họ và tên của bạn',
          msgPh: 'Nhập tin nhắn hoặc số Zalo...',
          ticketIntro: 'Yêu cầu sẽ hiển thị ngay trên bảng điều khiển của chủ nhà.',
          kindComplaint: 'Báo sự cố',
          kindIdea: 'Góp ý',
          kindMaint: 'Bảo trì',
          unitLabel: 'Số căn hộ',
          yourName: 'Tên của bạn',
          subject: 'Tiêu đề',
          subjectPh: 'Ví dụ: cần vệ sinh phòng hoặc lọc nước',
          details: 'Chi tiết',
          detailsPh: 'Mô tả tình trạng hoặc yêu cầu của bạn...',
          sentOk: 'Đã gửi yêu cầu đến chủ nhà.',
          submit: 'Gửi chủ nhà',
        }
      : lang === 'en'
        ? {
            title: 'Direct Owner Contact',
            subtitle: '178 Lê Am · no broker fees',
            tabChat: 'Support chat',
            tabTicket: 'Request / Issue',
            namePh: 'Your name',
            msgPh: 'Write a message...',
            ticketIntro: 'Requests appear immediately in the owner dashboard.',
            kindComplaint: 'Issue',
            kindIdea: 'Idea',
            kindMaint: 'Repair',
            unitLabel: 'Unit number',
            yourName: 'Your name',
            subject: 'Subject',
            subjectPh: 'e.g. cleaning or water filter check',
            details: 'Details',
            detailsPh: 'Describe your request or feedback...',
            sentOk: 'Request sent to the owner.',
            submit: 'Send to owner',
          }
        : {
            title: 'Связь с собственником',
            subtitle: 'Lê Am 178 · ответ без посредников',
            tabChat: 'Чат с поддержкой',
            tabTicket: 'Жалоба / Идея',
            namePh: 'Ваше имя',
            msgPh: 'Напишите сообщение...',
            ticketIntro: 'Обращение мгновенно появится в панели собственника в разделе «Жалобы и предложения».',
            kindComplaint: 'Жалоба',
            kindIdea: 'Идея',
            kindMaint: 'Ремонт',
            unitLabel: 'Номер квартиры',
            yourName: 'Ваше имя',
            subject: 'Тема',
            subjectPh: 'Например: нужна уборка или фильтр воды',
            details: 'Подробности',
            detailsPh: 'Опишите ситуацию или ваше предложение...',
            sentOk: 'Обращение отправлено и уже видно собственнику.',
            submit: 'Отправить собственнику',
          };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendChatMessage('guest', authorName.trim() || defaultAuthor, text, defaultApartmentCode);
    setText('');
  };

  const handleSendTicket = (e: FormEvent) => {
    e.preventDefault();
    if (!ticketTitle.trim() || !ticketMessage.trim()) return;
    createTicket({
      kind: ticketKind,
      title: ticketTitle,
      message: ticketMessage,
      authorName: authorName.trim() || defaultAuthor,
      apartmentCode: ticketCode,
      priority: ticketKind === 'complaint' ? 'high' : 'low',
    });
    setTicketTitle('');
    setTicketMessage('');
    setTicketSent(true);
    window.setTimeout(() => setTicketSent(false), 3500);
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/25" onClick={onClose}>
      <aside
        className="w-full max-w-[400px] h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
        aria-label={copy.title}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-900">{copy.title}</h2>
            <p className="text-xs text-slate-500">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="px-5 pt-3 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('chat')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === 'chat' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.tabChat}
            </button>
            <button
              type="button"
              onClick={() => setTab('ticket')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === 'ticket' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {copy.tabTicket}
            </button>
          </div>
        </div>

        {tab === 'chat' ? (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {chatMessages.map((msg) => {
                const isOwner = msg.sender === 'owner';
                return (
                  <div key={msg.id} className={`flex flex-col ${isOwner ? 'items-start' : 'items-end'}`}>
                    <div className="text-[11px] text-slate-500 mb-1">
                      {msg.authorName} · {msg.timestamp}
                    </div>
                    <div
                      className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isOwner ? 'bg-slate-100 text-slate-900' : 'bg-[#0F52BA] text-white'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendChat} className="p-4 border-t border-slate-200 space-y-2.5 shrink-0">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={copy.namePh}
                className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={copy.msgPh}
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-[#0F52BA] text-white rounded-lg hover:bg-[#0B3E8C] transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <form onSubmit={handleSendTicket} className="flex-1 overflow-y-auto p-5 space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">{copy.ticketIntro}</p>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'complaint', label: copy.kindComplaint },
                  { id: 'suggestion', label: copy.kindIdea },
                  { id: 'maintenance', label: copy.kindMaint },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTicketKind(item.id)}
                  className={`py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    ticketKind === item.id
                      ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">{copy.unitLabel}</span>
              <input
                type="text"
                value={ticketCode}
                onChange={(e) => setTicketCode(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg font-mono"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">{copy.yourName}</span>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">{copy.subject}</span>
              <input
                type="text"
                required
                placeholder={copy.subjectPh}
                value={ticketTitle}
                onChange={(e) => setTicketTitle(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">{copy.details}</span>
              <textarea
                required
                rows={4}
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder={copy.detailsPh}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg resize-none"
              />
            </label>

            {ticketSent && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {copy.sentOk}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] transition-colors cursor-pointer"
            >
              {copy.submit}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
