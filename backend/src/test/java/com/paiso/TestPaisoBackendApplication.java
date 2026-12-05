package com.paiso;

import org.springframework.boot.SpringApplication;

public class TestPaisoBackendApplication {

	public static void main(String[] args) {
		SpringApplication.from(PaisoBackendApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
