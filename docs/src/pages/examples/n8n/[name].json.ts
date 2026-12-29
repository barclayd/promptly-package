import client from '../../../../../examples/n8n/client.json';
import email from '../../../../../examples/n8n/email.json';
import support from '../../../../../examples/n8n/support.json';

const workflows = { support, email, client };

export const getStaticPaths = () =>
  Object.entries(workflows).map(([name, workflow]) => ({
    params: { name },
    props: { workflow },
  }));

export const GET = ({
  props,
}: {
  props: { workflow: (typeof workflows)[keyof typeof workflows] };
}) => Response.json(props.workflow);
