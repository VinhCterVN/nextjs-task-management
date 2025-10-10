import { people } from "@/lib/people";

export   const notifications = [
  {
    id: 1,
    title: 'New task assigned',
    message: `${people[0].name} assigned you to 'Help DStudio get more customers'`,
    time: '2 minutes ago',
    unread: true,
  },
  {
    id: 2,
    title: 'Meeting reminder',
    message: 'Kickoff Meeting starts in 30 minutes',
    time: '28 minutes ago',
    unread: true,
  },
  {
    id: 3,
    title: 'Task completed',
    message: `${people[2].name} completed 'Return a package'`,
    time: '1 hour ago',
    unread: false,
  },
  {
    id: 4,
    title: 'Comment added',
    message: `${people[1].name} commented on 'Plan a trip'`,
    time: '2 hours ago',
    unread: false,
  },
];