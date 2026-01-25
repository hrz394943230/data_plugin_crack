async function scrapeJdMessage() {
	// 从 chrome.storage 获取配置
	const storage = await chrome.storage.local.get(null);
	const appInfo = storage.appInfo || {};

	console.log("开始扫描京东聊天记录", appInfo);

	// 获取配置参数，使用默认值
	const jdPastDay = appInfo.jdPastDay || 1;
	const jdAssistants = appInfo.jdAssistants || "";
	const jdCustomerNum = appInfo.jdCustomerNum || 0;

	console.log("配置参数:", { jdPastDay, jdAssistants, jdCustomerNum });

	const rangeDate = getPastTimeRange("day", jdPastDay, true);
	console.log("当前查询时间:", rangeDate.startStr, "——", rangeDate.endStr);

	// 设置日期范围
	const dateInputs = document.querySelectorAll('input[id="date"], .kf-manage-lite-picker input');
	if (dateInputs.length >= 2) {
		simulateReactInput(dateInputs[0], rangeDate.startStr);
		simulateReactInput(dateInputs[1], rangeDate.endStr);
	}

	const list = [];
	const assistants = jdAssistants.split(",").filter(s => s.trim()) || [];

	console.log("解析后的客服列表:", assistants);
	console.log("客服数量:", assistants.length);

	if (assistants.length === 0) {
		console.log("未配置客服账号，请在插件设置中配置");
		return {
			domain: "jingdong",
			type: "message",
			data: [],
			fetchTime: new Date().toLocaleString(),
		};
	}

	try {
		// 步骤0: 切换到列表视图（用于设置查询条件）
		console.log("步骤0: 切换到列表视图");
		await switchToListView();

		for (let i = 0; i < assistants.length; i++) {
			console.log(`========== 处理第${i+1}个客服 ==========`);
			console.log("客服账号:", assistants[i]);

			// 步骤1: 选择客服范围并输入客服账号
			console.log("步骤1: 选择客服范围并输入客服账号");
			await selectServiceScopeAndInput(assistants[i]);

			await new Promise((resolve) => setTimeout(resolve, 1000));

			// 步骤2: 点击查询按钮
			console.log("步骤2: 点击查询按钮");
			await clickSearchButton();

			// 步骤3: 等待查询结果加载
			console.log("步骤3: 等待查询结果...");
			await new Promise((resolve) => setTimeout(resolve, 3000));

			// 步骤4: 切换到消息视图
			console.log("步骤4: 切换到消息视图");
			await switchToMessageView();

			// 步骤5: 从消息视图中抓取数据
			console.log("步骤5: 抓取消息数据");
			const tempList = await scrapeFromMessageView(assistants[i], jdCustomerNum);
			console.log("抓取到的数据:", tempList);

			for (let key in tempList) {
				list.push(...tempList[key]);
			}
		}
	} catch (error) {
		console.error("抓取过程中出错:", error);
	}

	console.log("聊天记录结果", list);
	console.log("总记录数:", list.length);
	console.log("即将返回数据结构:");
	console.log("  domain:", "jingdong");
	console.log("  type:", "message");
	console.log("  data部分 list 的值:", list);
	console.log("  fetchTime:", new Date().toLocaleString());

	// 确保正确创建 data 对象
	const dataPart = { list: list };
	console.log("创建的 dataPart:", dataPart);

	const result = {
		domain: "jingdong",
		type: "message",
		data: dataPart,
		fetchTime: new Date().toLocaleString(),
	};

	console.log("最终返回的数据:", result);
	console.log("result.data:", result.data);
	console.log("result.data.list:", result.data.list);

	return result;
}

// 选择客服范围并输入客服账号
async function selectServiceScopeAndInput(assistantName) {
	console.log("开始选择客服范围并输入:", assistantName);

	try {
		// 首先检查当前选择的是什么
		const scopeTypeInput = document.querySelector('input[id="servicePin_type"]');
		if (scopeTypeInput) {
			const scopeType = scopeTypeInput.value || document.querySelector('.kf-manage-lite-select-selection-item')?.textContent;
			console.log("当前客服范围:", scopeType);

			// 如果不是"客服账号"，需要切换
			if (scopeType && scopeType !== '客服账号' && scopeType !== '客服PIN') {
				console.log("需要切换到客服账号");
				scopeTypeInput.click();
				await new Promise((resolve) => setTimeout(resolve, 500));

				// 查找并点击"客服账号"选项
				const allOptions = document.querySelectorAll('.kf-manage-lite-select-item');
				for (const option of allOptions) {
					const text = option.textContent?.trim();
					if (text === '客服账号' || text === '客服PIN') {
						option.click();
						console.log("已选择客服账号");
						await new Promise((resolve) => setTimeout(resolve, 800));
						break;
					}
				}
			}
		}

		// 在客服搜索框中输入客服名/PIN
		const servicePinValue = document.querySelector('input[id="servicePin_value"]');
		if (servicePinValue) {
			console.log("找到客服搜索输入框");
			servicePinValue.click();
			await new Promise((resolve) => setTimeout(resolve, 500));

			simulateReactInput(servicePinValue, assistantName);
			console.log("已输入客服:", assistantName);
			await new Promise((resolve) => setTimeout(resolve, 1000));
		} else {
			console.log("未找到客服搜索输入框");
		}
	} catch (error) {
		console.error("选择客服范围时出错:", error);
	}
}

// 切换到列表视图
async function switchToListView() {
	try {
		// 查找列表视图tab
		const listViewTab = document.querySelector('#rc-tabs-0-tab-1') ||
		                   Array.from(document.querySelectorAll('.rc-tabs-tab, [class*="tabs-tab"]')).find(tab =>
		                    	tab.textContent.includes('列表视图')
		                    );
		if (listViewTab) {
			// 检查是否已激活
			if (!listViewTab.classList.contains('rc-tabs-tab-active') &&
			    !listViewTab.classList.contains('active')) {
				console.log("切换到列表视图");
				listViewTab.click();
				// 等待视图切换
				await new Promise((resolve) => setTimeout(resolve, 1500));
			} else {
				console.log("已在列表视图");
			}
		} else {
			console.log("未找到列表视图tab");
		}
	} catch (error) {
		console.error("切换列表视图时出错:", error);
	}
}

// 切换到消息视图
async function switchToMessageView() {
	try {
		// 查找消息视图tab
		const messageViewTab = document.querySelector('#rc-tabs-0-tab-2') ||
		                      Array.from(document.querySelectorAll('.rc-tabs-tab, [class*="tabs-tab"]')).find(tab =>
		                       	tab.textContent.includes('消息视图')
		                       );
		if (messageViewTab) {
			// 检查是否已激活
			if (!messageViewTab.classList.contains('rc-tabs-tab-active') &&
			    !messageViewTab.classList.contains('active')) {
				console.log("切换到消息视图");
				messageViewTab.click();
				// 等待视图切换
				await new Promise((resolve) => setTimeout(resolve, 1500));
			} else {
				console.log("已在消息视图");
			}
		} else {
			console.log("未找到消息视图tab");
		}
	} catch (error) {
		console.error("切换消息视图时出错:", error);
	}
}

// 从消息视图中抓取数据
async function scrapeFromMessageView(assistant, maxNum) {
	const tempData = {};

	// 等待顾客tabs加载
	console.log("等待顾客tabs加载...");
	await waitForRenderComplete2(document, '.chat-view-content-user-tab');
	await new Promise((resolve) => setTimeout(resolve, 1000));

	// 查找顾客tabs容器
	const userTabContainer = document.querySelector('.chat-view-content-user-tab');
	if (!userTabContainer) {
		console.log("未找到顾客tabs容器");
		return tempData;
	}

	// 查找所有顾客tab
	const allTabs = Array.from(userTabContainer.querySelectorAll('.rc-tabs-tab, [class*="tabs-tab"]'));
	console.log("找到所有tabs数量:", allTabs.length);
	allTabs.forEach((tab, i) => {
		console.log(`  Tab ${i+1}: "${tab.textContent.trim()}"`);
	});

	// 过滤出顾客tabs（排除系统tabs）
	const customerTabs = allTabs.filter(tab => {
		const text = tab.textContent.trim();
		return text && text !== '列表视图' && text !== '消息视图' && text.length < 50 && text.length > 2;
	});

	console.log(`过滤后找到 ${customerTabs.length} 个顾客`);

	if (customerTabs.length === 0) {
		console.log("未找到顾客tabs");
		return tempData;
	}

	// 如果设置了最大数量限制
	const limit = maxNum > 0 ? Math.min(maxNum, customerTabs.length) : customerTabs.length;

	for (let i = 0; i < limit; i++) {
		const customerTab = customerTabs[i];
		const customer = customerTab.textContent.trim();
		console.log(`处理顾客 ${i + 1}: ${customer}`);

		// 点击顾客tab
		if (!customerTab.classList.contains('rc-tabs-tab-active') &&
		    !customerTab.classList.contains('active')) {
			customerTab.click();
			await new Promise((resolve) => setTimeout(resolve, 1500));
		}

		// 等待聊天消息加载
		await new Promise((resolve) => setTimeout(resolve, 1000));

		// 抓取当前显示的聊天记录
		const messages = extractMessagesFromCurrentView(assistant, customer);
		console.log(`抓取到 ${messages.length} 条消息`);

		tempData[customer] = messages;
	}

	return tempData;
}

// 从当前消息视图提取消息
function extractMessagesFromCurrentView(assistant, customer) {
	const messages = [];

	// 查找聊天消息容器
	const chatContainer = document.querySelector('.chat-log-detail');
	if (!chatContainer) {
		console.log("未找到聊天消息容器");
		return messages;
	}

	// 查找所有消息块
	const messageBlocks = chatContainer.querySelectorAll('.msg-block');
	console.log(`找到 ${messageBlocks.length} 个消息块`);

	messageBlocks.forEach((block) => {
		// 提取消息信息
		const nameEl = block.querySelector('.msg-info .name');
		const timeEl = block.querySelector('.msg-time');
		const contentEl = block.querySelector('.rich-text-display');

		const sender = nameEl ? nameEl.textContent.trim() : "";
		const time = timeEl ? timeEl.textContent.trim() : "";
		const text = contentEl ? contentEl.textContent.trim() : "";

		// 判断角色 - 通过发送者名称判断
		let sendRole = "customer";
		if (sender === assistant) {
			sendRole = "assistant";
		}

		// 如果有有效数据，添加到结果中
		if (time || sender || text) {
			messages.push({
				time,
				sender,
				text,
				image: null,
				sendRole,
				customer,
				assistant
			});
		}
	});

	return messages;
}

// 点击查询按钮
async function clickSearchButton() {
	const buttons = Array.from(document.querySelectorAll('button'));
	const searchButton = buttons.find(btn =>
		btn.textContent.includes('查询') ||
		btn.textContent.includes('搜索')
	);

	if (searchButton) {
		console.log("点击查询按钮", searchButton);
		searchButton.click();
		await new Promise((resolve) => setTimeout(resolve, 500));
	} else {
		console.log("未找到查询按钮");
	}
}

// React 需要触发合成事件
function simulateReactInput(inputElement, value) {
	if (!inputElement) {
		return;
	}

	// 获取React事件处理器
	const reactProps = Object.keys(inputElement).find(
		(key) =>
			key.startsWith("__reactProps") || key.startsWith("__reactEventHandlers"),
	);

	if (reactProps && inputElement[reactProps]) {
		const props = inputElement[reactProps];

		// 设置值
		inputElement.value = value;

		// 触发React的onChange事件
		if (props.onChange) {
			const nativeEvent = new Event("input", { bubbles: true });
			Object.defineProperty(nativeEvent, "target", {
				value: inputElement,
				writable: false,
			});

			// React的合成事件
			props.onChange({
				target: inputElement,
				currentTarget: inputElement,
				type: "change",
				nativeEvent: nativeEvent,
				persist: () => {},
			});
		}

		// 触发onInput事件
		if (props.onInput) {
			props.onInput({
				target: inputElement,
				currentTarget: inputElement,
				type: "input",
			});
		}
	} else {
		// 普通DOM方法
		inputElement.value = value;
		inputElement.dispatchEvent(new Event("input", { bubbles: true }));
		inputElement.dispatchEvent(new Event("change", { bubbles: true }));
	}
}

async function loadAllMessage(node, maxTime = 5) {
	return new Promise((resolve) => {
		console.log("尝试滚动加载");
		let lastScrollTop = 0;
		let scrollCount = 0;
		const accumulateHeight = node.clientHeight || node.offsetHeight;
		const interval = setInterval(() => {
			console.log(`第 ${scrollCount} 次判断`);
			if (scrollCount >= maxTime || node.scrollHeight == accumulateHeight) {
				clearInterval(interval);
				resolve();
			} else if (
				node.scrollTop &&
				Math.abs(node.scrollTop - lastScrollTop) < 10
			) {
				scrollCount++;
				return;
			}
			console.log("当前滚动位置:", node.scrollTop);
			lastScrollTop = node.scrollTop;
			node.scrollTo(
				0,
				node.scrollTop + accumulateHeight - 10 * Math.random(),
				"smooth",
			);
			scrollCount++;
			maxTime++;
		}, 2000);
	});
}
