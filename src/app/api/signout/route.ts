export const POST = async (req: Request) => {
  return new Response(JSON.stringify({ message: 'Signed out successfully' }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  });
};
