import { fireEvent, render, screen } from '@testing-library/react';
import { ComboBox, Dropdown, Modal, Select, Tabs } from 'elast-ui';
import React, { useState } from 'react';

type Option = { value: string | number; label: string };
type Props = { options?: Option[]; value?: string | number; required?: boolean };

const fruits: Option[] = [
  { value: 'apple', label: '사과' },
  { value: 'banana', label: '바나나' },
];

const lists = {
  Select: ({ options = fruits, ...props }: Props & { onValueChange?: jest.Mock }) => (
    <Select {...props}>
      <Select.Trigger data-testid="keys">선택</Select.Trigger>
      <Select.OptionWrapper>
        {options.map(({ value, label }) => (
          <Select.Option key={label} value={value}>
            {label}
          </Select.Option>
        ))}
      </Select.OptionWrapper>
      <Select.Error>필수 항목입니다.</Select.Error>
    </Select>
  ),
  Dropdown: ({ options = fruits, ...props }: Props & { onValueChange?: jest.Mock }) => (
    <Dropdown {...props}>
      <Dropdown.Trigger data-testid="keys">선택</Dropdown.Trigger>
      <Dropdown.ItemWrapper>
        {options.map(({ value, label }) => (
          <Dropdown.Item key={label} value={value}>
            {label}
          </Dropdown.Item>
        ))}
      </Dropdown.ItemWrapper>
    </Dropdown>
  ),
  ComboBox: ({ options = fruits, ...props }: Props & { onValueChange?: jest.Mock }) => (
    <ComboBox {...props}>
      <ComboBox.Input data-testid="keys" />
      <ComboBox.OptionWrapper>
        {options.map(({ value, label }) => (
          <ComboBox.Option key={label} value={value}>
            {label}
          </ComboBox.Option>
        ))}
      </ComboBox.OptionWrapper>
      <ComboBox.Error>필수 항목입니다.</ComboBox.Error>
    </ComboBox>
  ),
};

const openList = (name: keyof typeof lists, props: Props = {}) => {
  const onValueChange = jest.fn();
  const List = lists[name];
  render(<List {...props} onValueChange={onValueChange} />);
  const target = screen.getByTestId('keys');
  fireEvent.click(target);
  const press = (key: string, init = {}) => fireEvent.keyDown(target, { key, ...init });
  return { target, press, onValueChange };
};

const focusedLabels = () =>
  Array.from(document.querySelectorAll('[data-focused]'), element => element.textContent);

describe.each(['Select', 'Dropdown', 'ComboBox'] as const)('%s 키보드 선택', name => {
  test('마지막 항목에서 ↓를 더 눌러도 마지막 항목에 머문다', () => {
    const { press } = openList(name);
    for (let i = 0; i < 5; i++) press('ArrowDown');
    expect(focusedLabels()).toEqual(['바나나']);
  });

  test.each([0, ''])('값이 %p인 항목도 Enter로 고를 수 있다', value => {
    const { press, onValueChange } = openList(name, { options: [{ value, label: '없음' }] });
    press('ArrowDown');
    press('Enter');
    expect(onValueChange).toHaveBeenCalledWith(value);
  });
});

describe('ComboBox 한글 입력', () => {
  test.each([
    ['Chrome', { isComposing: true }],
    ['Safari', { keyCode: 229 }],
  ])('%s에서 조합 중에 누른 Enter로는 고르지 않는다', (_, composing) => {
    const { press, onValueChange } = openList('ComboBox');
    press('ArrowDown');
    press('Enter', composing);
    expect(onValueChange).not.toHaveBeenCalled();
    press('Enter');
    expect(onValueChange).toHaveBeenCalledWith('apple');
  });

  // macOS의 Chrome과 Firefox는 조합을 끝내는 키를 조합 중에 한 번, 끝난 뒤에 한 번 더 보낸다
  test('조합을 끝내는 ↓ 한 번에 한 칸만 움직인다', () => {
    const { press } = openList('ComboBox');
    press('ArrowDown', { isComposing: true });
    press('ArrowDown');
    expect(focusedLabels()).toEqual(['사과']);
  });
});

test('ComboBox에서 검색해 고른 뒤 다시 열면 보이는 항목이 선택된다', () => {
  const { target, press, onValueChange } = openList('ComboBox');
  fireEvent.change(target, { target: { value: '바' } });
  press('ArrowDown');
  press('Enter');
  fireEvent.click(target);
  press('ArrowDown');
  expect(focusedLabels()).toEqual(['바나나']);
  press('Enter');
  expect(onValueChange).toHaveBeenLastCalledWith('banana');
});

// 빈 문자열은 아직 고르지 않은 상태라 placeholder가 보여야 한다
test.each([
  [0, '없음'],
  ['', ''],
])('ComboBox의 값이 %p이면 입력칸에 "%s"이 보인다', (value, shown) => {
  const { target } = openList('ComboBox', { value, options: [{ value, label: '없음' }] });
  expect(target).toHaveValue(shown);
});

describe.each(['Select', 'ComboBox'] as const)('%s 필수 입력', name => {
  const submit = (value?: string | number) => {
    const List = lists[name];
    const { container } = render(
      <form>
        <List value={value} required />
      </form>
    );
    // 기본 제출이 막히면 false
    return fireEvent.submit(container.querySelector('form') as HTMLFormElement);
  };

  test.each(['apple', 0])('값이 %p이면 폼을 그대로 제출한다', value => {
    expect(submit(value)).toBe(true);
    expect(screen.queryByText('필수 항목입니다.')).not.toBeInTheDocument();
  });

  test.each([undefined, ''])('값이 %p이면 제출을 막고 에러를 보여준다', value => {
    expect(submit(value)).toBe(false);
    expect(screen.getByText('필수 항목입니다.')).toBeInTheDocument();
  });
});

describe('Tabs 키보드', () => {
  const onKeyDown = jest.fn();
  beforeEach(() => {
    onKeyDown.mockClear();
    render(
      <Tabs>
        <Tabs.TabsWrapper>
          <Tabs.Tab>탭 1</Tabs.Tab>
          <Tabs.Tab onKeyDown={onKeyDown}>
            탭 2<input />
          </Tabs.Tab>
        </Tabs.TabsWrapper>
        <Tabs.ContentWrapper>
          <Tabs.Content>내용 1</Tabs.Content>
          <Tabs.Content>내용 2</Tabs.Content>
        </Tabs.ContentWrapper>
      </Tabs>
    );
  });

  test.each(['Enter', ' '])('%p 키로 탭을 연다', key => {
    fireEvent.keyDown(screen.getByText('탭 2'), { key });
    expect(screen.getByText('내용 2')).toBeInTheDocument();
  });

  test('탭에 넘긴 onKeyDown도 실행한다', () => {
    fireEvent.keyDown(screen.getByText('탭 2'), { key: 'Enter' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  test('탭 안의 입력칸에서 누른 Space는 가로채지 않는다', () => {
    expect(fireEvent.keyDown(screen.getByRole('textbox'), { key: ' ' })).toBe(true);
    expect(screen.getByText('내용 1')).toBeInTheDocument();
  });
});

test('Modal은 dialog로 읽히고, 닫히면 열기 전 자리로 포커스를 돌려준다', () => {
  const Example = () => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button onClick={() => setOpen(true)}>열기</button>
        <Modal open={open} onClose={() => setOpen(false)}>
          <Modal.Title>제목</Modal.Title>
        </Modal>
      </>
    );
  };
  render(<Example />);
  const button = screen.getByText('열기');
  button.focus();
  fireEvent.click(button);

  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(dialog).toHaveFocus();

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(button).toHaveFocus();
});
