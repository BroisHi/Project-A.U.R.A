"use client";

import AccountSettingsForm from "./AccountSettingsForm";

type Props = {
  email: string;
  name?: string | null;
  image?: string | null;
};

export default function AccountSettingsContainer(props: Props) {
  return <AccountSettingsForm {...props} />;
}
