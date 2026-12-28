// Both the in-page preview and the loopback server use the same fictional tickets.
export const tickets = [
  {
    ticket: 'Order 4821 was due yesterday.',
    reply:
      'Sorry your delivery is late. We can check the tracking for order 4821.',
  },
  {
    ticket: 'My delivery was due yesterday.',
    reply:
      'Sorry your delivery is late. Could you share your order number so we can check the tracking?',
  },
];

export const sampleReply = (message: string) => {
  const sample = tickets.find(({ ticket }) => message === `Ticket: ${ticket}`);
  if (!sample) {
    throw new Error('Unexpected message. Check the ticket template.');
  }
  return sample.reply;
};
